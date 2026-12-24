import os
import textwrap
import tempfile
from pathlib import Path
from lectrace.tracer import execute


def _write(content: str) -> Path:
    tmp = tempfile.NamedTemporaryFile(suffix=".py", delete=False, mode="w")
    tmp.write(textwrap.dedent(content))
    tmp.close()
    return Path(tmp.name)


def test_basic_execution():
    path = _write("""
        def main():
            x = 1
            y = 2
    """)
    trace = execute(path)
    assert len(trace.steps) > 0
    assert trace.metadata.error is None


def test_inspect_directive():
    path = _write("""
        def main():
            x = 42  # @inspect x
    """)
    trace = execute(path)
    env_steps = [s for s in trace.steps if s.env]
    assert env_steps
    val = env_steps[-1].env.get("x")
    assert val is not None
    assert val["contents"] == 42


def test_hide_directive():
    path = _write("""
        def main():
            secret = 1  # @hide
            visible = 2
    """)
    trace = execute(path)
    rel_path = list(trace.hidden_line_numbers.keys())[0]
    assert len(trace.hidden_line_numbers[rel_path]) >= 1


def test_partial_trace_on_error():
    path = _write("""
        def main():
            x = 1  # @inspect x
            raise RuntimeError("oops")
    """)
    trace = execute(path)
    assert trace.metadata.error is not None
    assert trace.metadata.error.exception_type == "RuntimeError"
    assert len(trace.steps) > 0


def test_version_in_metadata():
    path = _write("""
        def main():
            pass
    """)
    trace = execute(path)
    assert trace.version == "2"
    assert trace.metadata.python_version
    assert trace.metadata.lectrace_version


def test_inspect_all():
    path = _write("""
        def main():
            a = 10
            b = "hello"
    """)
    trace = execute(path, inspect_all=True)
    all_envs = {k: v for s in trace.steps for k, v in s.env.items()}
    assert "a" in all_envs or "b" in all_envs


def test_stepover_does_not_enter_function():
    path = _write("""
        def main():
            result = helper()  # @stepover

        def helper():
            x = 99
            return x
    """)
    trace = execute(path)
    function_names = {frame.function_name for s in trace.steps for frame in s.stack}
    assert "helper" not in function_names


def test_stepover_in_loop_skips_every_pass():
    path = _write("""
        def main():
            for i in range(4):
                a = helper(i)  # @stepover
                b = helper(  # @stepover
                    a
                )
            c = other()

        def helper(x):
            return x + 1

        def other():
            return 5
    """)
    trace = execute(path)
    function_names = {frame.function_name for s in trace.steps for frame in s.stack}
    assert "helper" not in function_names
    assert "other" in function_names


def test_helper_function_locals_shown_automatically():
    path = _write("""
        def main():
            add(1, 2)

        def add(a, b):
            result = a + b
            return result
    """)
    trace = execute(path)
    all_envs = {k: v for s in trace.steps for k, v in s.env.items()}
    assert "result" in all_envs


def test_call_stack_depth_inside_helper():
    path = _write("""
        def main():
            helper()

        def helper():
            x = 1
    """)
    trace = execute(path)
    deep_steps = [s for s in trace.steps if len(s.stack) >= 2]
    assert deep_steps
    fn_names = {frame.function_name for s in deep_steps for frame in s.stack}
    assert "main" in fn_names
    assert "helper" in fn_names


def test_bare_inspect_shows_all_locals():
    path = _write("""
        def main():
            a = 1
            b = 2  # @inspect
    """)
    trace = execute(path)
    all_envs = {k: v for s in trace.steps for k, v in s.env.items()}
    assert "a" in all_envs
    assert "b" in all_envs


def test_invisible_line_creates_no_step():
    path = _write("""
        def main():
            x = 1
            y = 2  # @invisible
            z = 3
    """)
    trace = execute(path)
    source_lines = [s.stack[-1].source_line for s in trace.steps]
    assert not any("y = 2" in l for l in source_lines)


def test_invisible_line_is_hidden():
    path = _write("""
        def main():
            x = 1
            y = 2  # @invisible
            z = 3
    """)
    trace = execute(path)
    rel_path = list(trace.hidden_line_numbers.keys())[0]
    hidden = trace.hidden_line_numbers[rel_path]
    src_lines = list(trace.files.values())[0].split("\n")
    invisible_lineno = next(
        i for i, l in enumerate(src_lines, start=1) if "y = 2" in l
    )
    assert invisible_lineno in hidden


def test_multiline_table_call_hides_continuation_lines():
    path = _write("""
        from lectrace import table

        def main():
            table(
                [[1, 2]],
                headers=["a", "b"],
            )
    """)
    trace = execute(path)
    hidden = next(iter(trace.hidden_line_numbers.values()))
    src_lines = next(iter(trace.files.values())).split("\n")
    start = next(i for i, l in enumerate(src_lines, start=1) if "table(" in l)
    assert start not in hidden
    assert all(ln in hidden for ln in range(start + 1, start + 4))

def test_invisible_variable_visible_in_next_step():
    path = _write("""
        def main():
            y = 2  # @invisible
            z = y + 1  # @inspect z
    """)
    trace = execute(path)
    env_steps = [s for s in trace.steps if "z" in s.env]
    assert env_steps
    assert env_steps[-1].env["z"]["contents"] == 3


def test_named_states_mark_their_steps():
    path = _write("""
        def main():
            a = 1  # @state Setup
            b = 2
            c = a + b  # @state Add them
    """)
    trace = execute(path)
    assert [s.name for s in trace.states] == ["Setup", "Add them"]
    first, second = trace.states
    assert trace.steps[first.step_index].stack[-1].line_number == first.line_number == 3
    assert trace.steps[second.step_index].stack[-1].line_number == 5
    assert first.step_index < second.step_index
    assert first.elapsed_s >= 0 and second.elapsed_s >= 0


def test_named_state_in_loop_marks_first_pass_only():
    path = _write("""
        def main():
            total = 0
            for i in range(3):
                total += i  # @state Accumulate
    """)
    trace = execute(path)
    assert len(trace.states) == 1
    first_hit = next(
        i for i, s in enumerate(trace.steps) if s.stack[-1].line_number == 5
    )
    assert trace.states[0].step_index == first_hit


def test_named_state_inside_helper():
    path = _write("""
        def helper():
            return 1  # @state In helper

        def main():
            x = helper()  # @state Call
    """)
    trace = execute(path)
    assert [s.name for s in trace.states] == ["Call", "In helper"]
    assert trace.steps[trace.states[1].step_index].stack[-1].function_name == "helper"


def test_named_state_under_stepover_is_skipped():
    path = _write("""
        def helper():
            return 1  # @state In helper

        def main():
            x = helper()  # @stepover
    """)
    assert execute(path).states == []


def test_named_state_timing_covers_slow_section():
    path = _write("""
        import time

        def main():
            a = 1  # @state Fast
            b = 2  # @state Slow
            time.sleep(0.2)
            c = 3  # @state End
    """)
    fast, slow, _end = execute(path).states
    assert slow.elapsed_s >= 0.2 > fast.elapsed_s


def test_states_survive_error():
    path = _write("""
        def main():
            a = 1  # @state Before
            raise RuntimeError("oops")
    """)
    trace = execute(path)
    assert trace.metadata.error is not None
    assert [s.name for s in trace.states] == ["Before"]


def test_helper_edits_are_seen_by_the_next_trace(tmp_path):
    helper = tmp_path / "_data.py"
    helper.write_text("VALUE = 1\n")
    lecture = tmp_path / "lecture.py"
    lecture.write_text(textwrap.dedent("""
        from _data import VALUE

        def main():
            x = VALUE  # @inspect x
    """))

    first = execute(lecture)
    helper.write_text("VALUE = 2\n")
    # Python's bytecode cache keys on whole-second mtime and size, both equal
    # here; a real save happens later, so move the mtime on as one would.
    mtime = helper.stat().st_mtime + 2
    os.utime(helper, (mtime, mtime))
    second = execute(lecture)

    assert first.steps[-1].env["x"]["contents"] == 1
    # Without dropping the helper module, the second trace would reuse VALUE = 1.
    assert second.steps[-1].env["x"]["contents"] == 2
    assert [Path(d).name for d in second.dependencies] == ["_data.py"]


def test_modules_with_a_made_up_file_are_not_dependencies(tmp_path, monkeypatch):
    # torch.ops and torch.classes set __file__ to a bare "_ops.py"; the lecture
    # folder has no such file, so recording it would break the next build.
    helper = tmp_path / "_fake.py"
    helper.write_text(textwrap.dedent("""
        import sys, types
        fake = types.ModuleType("fake_ops")
        fake.__file__ = "_ops.py"
        sys.modules["fake_ops"] = fake
    """))
    lecture = tmp_path / "lecture.py"
    lecture.write_text("import _fake\n\ndef main():\n    x = 1\n")
    # Built from the lecture folder, as `lectrace build` is, a bare name resolves into it.
    monkeypatch.chdir(tmp_path)

    trace = execute(lecture)

    assert [Path(d).name for d in trace.dependencies] == ["_fake.py"]
