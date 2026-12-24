var mt=Object.defineProperty,pt=Object.defineProperties,_t=Object.getOwnPropertyDescriptors,se=Object.getOwnPropertySymbols,Ge=Object.prototype.hasOwnProperty,He=Object.prototype.propertyIsEnumerable,ye=(t,e)=>(e=Symbol[t])?e:Symbol.for("Symbol."+t),gt=Math.pow,we=(t,e,r)=>e in t?mt(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,M=(t,e)=>{for(var r in e||(e={}))Ge.call(e,r)&&we(t,r,e[r]);if(se)for(var r of se(e))He.call(e,r)&&we(t,r,e[r]);return t},D=(t,e)=>pt(t,_t(e)),Se=(t,e)=>{var r={};for(var n in t)Ge.call(t,n)&&e.indexOf(n)<0&&(r[n]=t[n]);if(t!=null&&se)for(var n of se(t))e.indexOf(n)<0&&He.call(t,n)&&(r[n]=t[n]);return r},m=(t,e,r)=>we(t,typeof e!="symbol"?e+"":e,r),u=(t,e,r)=>new Promise((n,s)=>{var a=i=>{try{o(r.next(i))}catch(c){s(c)}},l=i=>{try{o(r.throw(i))}catch(c){s(c)}},o=i=>i.done?n(i.value):Promise.resolve(i.value).then(a,l);o((r=r.apply(t,e)).next())}),J=function(t,e){this[0]=t,this[1]=e},Me=(t,e,r)=>{var n=(l,o,i,c)=>{try{var h=r[l](o),_=(o=h.value)instanceof J,b=h.done;Promise.resolve(_?o[0]:o).then(d=>_?n(l==="return"?l:"next",o[1]?{done:d.done,value:d.value}:d,i,c):i({value:d,done:b})).catch(d=>n("throw",d,i,c))}catch(d){c(d)}},s=l=>a[l]=o=>new Promise((i,c)=>n(l,o,i,c)),a={};return r=r.apply(t,e),a[ye("asyncIterator")]=()=>a,s("next"),s("throw"),s("return"),a},Je=(t,e,r)=>(e=t[ye("asyncIterator")])?e.call(t):(t=t[ye("iterator")](),e={},r=(n,s)=>(s=t[n])&&(e[n]=a=>new Promise((l,o,i)=>(a=s.call(t,a),i=a.done,Promise.resolve(a.value).then(c=>l({value:c,done:i}),o)))),r("next"),r("return"),e),Ye={maxFileSize:4*1024*1024*1024-1,shardSize:2*1024*1024*1024},Ke=1179993927,Ve="general.alignment",yt="split.no",Qe="split.count",wt="split.tensors.count",bt={0:1,1:1,2:2,3:2,4:4,5:4,6:4,7:1,10:8,11:8,12:8},Xe=class extends Error{},vt=class{constructor(t){this.bytes=t,m(this,"pos",0),m(this,"view"),this.view=new DataView(t.buffer,t.byteOffset,t.byteLength)}need(t){if(this.pos+t>this.bytes.byteLength)throw new Xe}u32(){this.need(4);const t=this.view.getUint32(this.pos,!0);return this.pos+=4,t}u16(){this.need(2);const t=this.view.getUint16(this.pos,!0);return this.pos+=2,t}u64(){this.need(8);const t=Number(this.view.getBigUint64(this.pos,!0));return this.pos+=8,t}skip(t){this.need(t),this.pos+=t}str(){const t=this.u64();this.need(t);const e=new TextDecoder().decode(this.bytes.subarray(this.pos,this.pos+t));return this.pos+=t,e}skipValue(t){if(t===8)this.skip(this.u64());else if(t===9){const e=this.u32(),r=this.u64();if(e===8||e===9)for(let n=0;n<r;n++)this.skipValue(e);else this.skip(r*this.typeSize(e))}else this.skip(this.typeSize(t))}slice(t){return this.bytes.slice(t,this.pos)}typeSize(t){const e=bt[t];if(e===void 0)throw new Error(`Unknown GGUF type ${t}`);return e}},kt=t=>{const e=new vt(t);if(e.u32()!==Ke)throw new Error("Not a GGUF file");const r=e.u32();if(r<2)throw new Error(`Unsupported GGUF version ${r}`);const n=e.u64(),s=e.u64(),a=[];let l=32,o=0,i="",c="";for(let b=0;b<s;b++){const d=e.pos,f=e.str(),A=e.u32();f===Ve&&A===4?l=e.u32():f===Qe&&A===2?o=e.u16():f==="general.architecture"&&A===8?i=e.str():f==="general.type"&&A===8?c=e.str():e.skipValue(A),a.push({key:f,raw:e.slice(d)})}const h=[];for(let b=0;b<n;b++){const d=e.pos,f=e.str(),A=e.u32();e.skip(A*8+4);const N=e.slice(d);h.push({name:f,raw:N,offset:e.u64()})}const _=Math.ceil(e.pos/l)*l;return{version:r,splitCount:o,arch:i,type:c,kvs:a,tensors:h,alignment:l,dataStart:_}},Ze=t=>u(void 0,null,function*(){let e=8388608;for(;;){e=Math.min(e,t.size);const r=new Uint8Array(yield t.slice(0,e).arrayBuffer());try{return kt(r)}catch(n){if(!(n instanceof Xe)||e===t.size)throw n;e*=4}}}),Mt=t=>u(void 0,null,function*(){const e=yield Ze(t);return{arch:e.arch,type:e.type,splitCount:e.splitCount,tensorNames:e.tensors.map(r=>r.name)}}),Nt=class{constructor(){m(this,"parts",[]),m(this,"length",0)}bytes(t){this.parts.push(t),this.length+=t.byteLength}num(t,e,r){const n=new Uint8Array(e);r(new DataView(n.buffer)),this.bytes(n)}u16(t){this.num(t,2,e=>e.setUint16(0,t,!0))}u32(t){this.num(t,4,e=>e.setUint32(0,t,!0))}i32(t){this.num(t,4,e=>e.setInt32(0,t,!0))}u64(t){this.num(t,8,e=>e.setBigUint64(0,BigInt(t),!0))}str(t){const e=new TextEncoder().encode(t);this.u64(e.byteLength),this.bytes(e)}finish(t){const e=Math.ceil(this.length/t)*t,r=new Uint8Array(e);let n=0;for(const s of this.parts)r.set(s,n),n+=s.byteLength;return r}},St=t=>u(void 0,null,function*(){const{maxFileSize:e,shardSize:r}=Ye;if(t.size<e)return[t];const n=yield Ze(t);if(n.splitCount>1)throw new Error("A shard of a split GGUF is bigger than 4GB, please split the model into smaller shards");const{tensors:s,alignment:a,dataStart:l}=n,o=t.size-l,i=[];let c=0;s.forEach((d,f)=>{const A=f+1<s.length?s[f+1].offset:o;if(A<d.offset||f===0&&d.offset!==0)throw new Error("GGUF tensors are not stored in order");(i.length===0||A-c>r)&&(i.push([]),c=d.offset),i[i.length-1].push(d)});const h=n.kvs.find(d=>d.key===Ve),_=(t.name||"model").replace(/\.gguf$/i,""),b=d=>String(d).padStart(5,"0");return i.map((d,f)=>{const A=d[0].offset,N=f+1<i.length?i[f+1][0].offset:o,p=f===0?n.kvs.filter(U=>!U.key.startsWith("split.")):h?[h]:[],k=new Nt;k.u32(Ke),k.u32(n.version),k.u64(d.length),k.u64(p.length+3);for(const U of p)k.bytes(U.raw);k.str(yt),k.u32(2),k.u16(f),k.str(Qe),k.u32(2),k.u16(i.length),k.str(wt),k.u32(5),k.i32(s.length);for(const U of d)k.bytes(U.raw),k.u64(U.offset-A);const R=k.finish(a),I=t.slice(l+A,l+N);return new File([R,I],`${_}-${b(f+1)}-of-${b(i.length)}.gguf`)})}),et=1,tt={erro_evt:{name:"erro_evt",structName:"glue_msg_error",className:"GlueMsgError",fields:[{type:"str",name:"message",isNullable:!1}]},load_req:{name:"load_req",structName:"glue_msg_load_req",className:"GlueMsgLoadReq",fields:[{type:"arr_str",name:"model_paths",isNullable:!1},{type:"str",name:"mmproj_path",isNullable:!0},{type:"bool",name:"n_ctx_auto",isNullable:!1},{type:"bool",name:"use_mmap",isNullable:!1},{type:"bool",name:"use_mlock",isNullable:!1},{type:"int",name:"n_gpu_layers",isNullable:!1},{type:"bool",name:"token_embd_on_gpu",isNullable:!0},{type:"int",name:"rpc_mem_max",isNullable:!0},{type:"int",name:"n_ctx",isNullable:!1},{type:"int",name:"n_threads",isNullable:!1},{type:"str",name:"model_alias",isNullable:!0},{type:"int",name:"log_level",isNullable:!0},{type:"bool",name:"embeddings",isNullable:!0},{type:"bool",name:"offload_kqv",isNullable:!0},{type:"int",name:"n_batch",isNullable:!0},{type:"int",name:"n_ubatch",isNullable:!0},{type:"int",name:"n_parallel",isNullable:!0},{type:"str",name:"pooling_type",isNullable:!0},{type:"str",name:"rope_scaling_type",isNullable:!0},{type:"float",name:"rope_freq_base",isNullable:!0},{type:"float",name:"rope_freq_scale",isNullable:!0},{type:"float",name:"yarn_ext_factor",isNullable:!0},{type:"float",name:"yarn_attn_factor",isNullable:!0},{type:"float",name:"yarn_beta_fast",isNullable:!0},{type:"float",name:"yarn_beta_slow",isNullable:!0},{type:"int",name:"yarn_orig_ctx",isNullable:!0},{type:"str",name:"cache_type_k",isNullable:!0},{type:"str",name:"cache_type_v",isNullable:!0},{type:"bool",name:"kv_unified",isNullable:!0},{type:"bool",name:"flash_attn",isNullable:!0},{type:"bool",name:"swa_full",isNullable:!0},{type:"int",name:"n_ctx_checkpoints",isNullable:!0},{type:"int",name:"checkpoint_min_step",isNullable:!0},{type:"str",name:"chat_template",isNullable:!0},{type:"bool",name:"jinja",isNullable:!0},{type:"arr_str",name:"default_template_kwargs_keys",isNullable:!0},{type:"arr_str",name:"default_template_kwargs_vals",isNullable:!0},{type:"bool",name:"reasoning",isNullable:!0},{type:"int",name:"image_min_tokens",isNullable:!0},{type:"int",name:"image_max_tokens",isNullable:!0},{type:"bool",name:"warmup",isNullable:!0},{type:"bool",name:"no_kv_offload",isNullable:!0},{type:"bool",name:"mmproj_offload",isNullable:!0},{type:"bool",name:"cont_batching",isNullable:!0},{type:"int",name:"n_keep",isNullable:!0},{type:"bool",name:"ctx_shift",isNullable:!0},{type:"bool",name:"cache_idle_slots",isNullable:!0},{type:"int",name:"n_cache_reuse",isNullable:!0},{type:"arr_str",name:"lora_paths",isNullable:!0},{type:"arr_float",name:"lora_scales",isNullable:!0},{type:"bool",name:"lora_init_without_apply",isNullable:!0},{type:"str",name:"spec_draft_model",isNullable:!0},{type:"int",name:"spec_draft_ngl",isNullable:!0},{type:"int",name:"spec_draft_n_max",isNullable:!0},{type:"int",name:"spec_draft_n_min",isNullable:!0},{type:"float",name:"spec_draft_p_min",isNullable:!0},{type:"int",name:"spec_draft_threads",isNullable:!0},{type:"int",name:"spec_draft_threads_batch",isNullable:!0},{type:"str",name:"spec_type",isNullable:!0},{type:"int",name:"spec_ngram_simple_size_n",isNullable:!0},{type:"int",name:"spec_ngram_simple_size_m",isNullable:!0},{type:"int",name:"spec_ngram_simple_min_hits",isNullable:!0},{type:"int",name:"spec_ngram_mod_n_min",isNullable:!0},{type:"int",name:"spec_ngram_mod_n_max",isNullable:!0},{type:"int",name:"spec_ngram_mod_n_match",isNullable:!0},{type:"arr_str",name:"kv_overrides_keys",isNullable:!0},{type:"arr_str",name:"kv_overrides_vals",isNullable:!0},{type:"int",name:"reasoning_budget_tokens",isNullable:!0},{type:"str",name:"reasoning_budget_message",isNullable:!0},{type:"str",name:"reasoning_format",isNullable:!0},{type:"bool",name:"skip_chat_parsing",isNullable:!0},{type:"bool",name:"prefill_assistant",isNullable:!0}]},load_res:{name:"load_res",structName:"glue_msg_load_res",className:"GlueMsgLoadRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"int",name:"n_rpc_workers",isNullable:!1},{type:"int",name:"n_ctx",isNullable:!1},{type:"int",name:"n_batch",isNullable:!1},{type:"int",name:"n_ubatch",isNullable:!1},{type:"int",name:"n_vocab",isNullable:!1},{type:"int",name:"n_ctx_train",isNullable:!1},{type:"int",name:"n_embd",isNullable:!1},{type:"int",name:"n_layer",isNullable:!1},{type:"arr_str",name:"metadata_key",isNullable:!1},{type:"arr_str",name:"metadata_val",isNullable:!1},{type:"int",name:"token_bos",isNullable:!1},{type:"int",name:"token_eos",isNullable:!1},{type:"int",name:"token_eot",isNullable:!1},{type:"arr_int",name:"list_tokens_eog",isNullable:!1},{type:"bool",name:"add_bos_token",isNullable:!1},{type:"bool",name:"add_eos_token",isNullable:!1},{type:"bool",name:"has_encoder",isNullable:!1},{type:"int",name:"token_decoder_start",isNullable:!1},{type:"str",name:"media_marker",isNullable:!1},{type:"bool",name:"has_image_input",isNullable:!1},{type:"bool",name:"has_audio_input",isNullable:!1},{type:"bool",name:"has_video_input",isNullable:!1},{type:"bool",name:"has_audio_output",isNullable:!1},{type:"bool",name:"has_chat",isNullable:!1},{type:"bool",name:"has_audio_stream",isNullable:!1},{type:"bool",name:"has_live_asr",isNullable:!1},{type:"bool",name:"has_audio_duplex",isNullable:!1},{type:"int",name:"audio_input_rate",isNullable:!1},{type:"int",name:"audio_output_rate",isNullable:!1},{type:"int",name:"audio_output_channels",isNullable:!1},{type:"arr_str",name:"audio_voices",isNullable:!1}]},cmpl_req:{name:"cmpl_req",structName:"glue_msg_completion_req",className:"GlueMsgCompletionReq",fields:[{type:"bool",name:"is_chat",isNullable:!1},{type:"bool",name:"is_asr",isNullable:!1},{type:"str",name:"data_json",isNullable:!1},{type:"arr_raw",name:"files",isNullable:!1}]},cmpl_res:{name:"cmpl_res",structName:"glue_msg_completion_res",className:"GlueMsgCompletionRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"int",name:"req_id",isNullable:!1}]},embd_req:{name:"embd_req",structName:"glue_msg_embedding_req",className:"GlueMsgEmbeddingReq",fields:[{type:"str",name:"data_json",isNullable:!1},{type:"arr_raw",name:"files",isNullable:!1}]},embd_res:{name:"embd_res",structName:"glue_msg_embedding_res",className:"GlueMsgEmbeddingRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"str",name:"message",isNullable:!1},{type:"int",name:"req_id",isNullable:!1}]},rrnk_req:{name:"rrnk_req",structName:"glue_msg_rerank_req",className:"GlueMsgRerankReq",fields:[{type:"str",name:"data_json",isNullable:!1}]},rrnk_res:{name:"rrnk_res",structName:"glue_msg_rerank_res",className:"GlueMsgRerankRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"int",name:"req_id",isNullable:!1}]},sys1_req:{name:"sys1_req",structName:"glue_msg_systemone_req",className:"GlueMsgSystemoneReq",fields:[{type:"str",name:"data_json",isNullable:!1}]},sys1_res:{name:"sys1_res",structName:"glue_msg_systemone_res",className:"GlueMsgSystemoneRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"int",name:"req_id",isNullable:!1}]},tts__req:{name:"tts__req",structName:"glue_msg_tts_req",className:"GlueMsgTtsReq",fields:[{type:"str",name:"data_json",isNullable:!1},{type:"arr_raw",name:"files",isNullable:!1}]},tts__res:{name:"tts__res",structName:"glue_msg_tts_res",className:"GlueMsgTtsRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"str",name:"message",isNullable:!1},{type:"int",name:"req_id",isNullable:!1}]},rtst_req:{name:"rtst_req",structName:"glue_msg_realtime_start_req",className:"GlueMsgRealtimeStartReq",fields:[{type:"str",name:"data_json",isNullable:!1}]},rtst_res:{name:"rtst_res",structName:"glue_msg_realtime_start_res",className:"GlueMsgRealtimeStartRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"str",name:"message",isNullable:!1},{type:"int",name:"req_id",isNullable:!1}]},rtsd_req:{name:"rtsd_req",structName:"glue_msg_realtime_send_req",className:"GlueMsgRealtimeSendReq",fields:[{type:"int",name:"req_id",isNullable:!1},{type:"str",name:"data_json",isNullable:!1}]},rtsd_res:{name:"rtsd_res",structName:"glue_msg_realtime_send_res",className:"GlueMsgRealtimeSendRes",fields:[{type:"bool",name:"success",isNullable:!1}]},gres_req:{name:"gres_req",structName:"glue_msg_get_result_req",className:"GlueMsgGetResultReq",fields:[{type:"int",name:"req_id",isNullable:!1}]},gres_res:{name:"gres_res",structName:"glue_msg_get_result_res",className:"GlueMsgGetResultRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"bool",name:"has_more",isNullable:!1},{type:"bool",name:"is_error",isNullable:!1},{type:"str",name:"data_json",isNullable:!1},{type:"raw",name:"data_raw",isNullable:!1}]},cncl_req:{name:"cncl_req",structName:"glue_msg_cancel_req",className:"GlueMsgCancelReq",fields:[{type:"int",name:"req_id",isNullable:!1}]},cncl_res:{name:"cncl_res",structName:"glue_msg_cancel_res",className:"GlueMsgCancelRes",fields:[{type:"bool",name:"success",isNullable:!1}]},slsv_req:{name:"slsv_req",structName:"glue_msg_slot_save_req",className:"GlueMsgSlotSaveReq",fields:[{type:"int",name:"id_slot",isNullable:!1}]},slsv_res:{name:"slsv_res",structName:"glue_msg_slot_save_res",className:"GlueMsgSlotSaveRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"str",name:"message",isNullable:!1},{type:"int",name:"n_tokens",isNullable:!1},{type:"raw",name:"data",isNullable:!1}]},slrs_req:{name:"slrs_req",structName:"glue_msg_slot_restore_req",className:"GlueMsgSlotRestoreReq",fields:[{type:"int",name:"id_slot",isNullable:!1},{type:"raw",name:"data",isNullable:!1}]},slrs_res:{name:"slrs_res",structName:"glue_msg_slot_restore_res",className:"GlueMsgSlotRestoreRes",fields:[{type:"bool",name:"success",isNullable:!1},{type:"str",name:"message",isNullable:!1},{type:"int",name:"n_tokens",isNullable:!1}]},tokn_req:{name:"tokn_req",structName:"glue_msg_tokenize_req",className:"GlueMsgTokenizeReq",fields:[{type:"str",name:"data_json",isNullable:!1}]},tokn_res:{name:"tokn_res",structName:"glue_msg_tokenize_res",className:"GlueMsgTokenizeRes",fields:[{type:"str",name:"data_json",isNullable:!1}]},dtkn_req:{name:"dtkn_req",structName:"glue_msg_detokenize_req",className:"GlueMsgDetokenizeReq",fields:[{type:"str",name:"data_json",isNullable:!1}]},dtkn_res:{name:"dtkn_res",structName:"glue_msg_detokenize_res",className:"GlueMsgDetokenizeRes",fields:[{type:"str",name:"data_json",isNullable:!1}]},tbop_req:{name:"tbop_req",structName:"glue_msg_test_backend_ops_req",className:"GlueMsgTestBackendOpsReq",fields:[{type:"arr_str",name:"args",isNullable:!1}]},tbop_res:{name:"tbop_res",structName:"glue_msg_test_backend_ops_res",className:"GlueMsgTestBackendOpsRes",fields:[{type:"int",name:"retcode",isNullable:!1},{type:"bool",name:"success",isNullable:!1}]}},Z=new Uint8Array([71,76,85,69]),Ne=0,At=1,Et=2,Rt=3,xt=4,Ct=5,Pt=6,Ft=7,Tt=8,It=9,Ut=10,nt={str:xt,int:Et,float:Rt,bool:At,raw:Ct,arr_str:It,arr_int:Ft,arr_float:Tt,arr_bool:Pt,arr_raw:Ut,null:Ne};function Lt(t){let e=0;const r=new DataView(t.buffer),n=()=>{const p=r.getUint32(e,!0);return e+=4,p},s=()=>{const p=r.getInt32(e,!0);return e+=4,p},a=()=>{const p=r.getFloat32(e,!0);return e+=4,p},l=()=>n()!==0,o=p=>{const k=p??n(),R=new TextDecoder().decode(t.slice(e,e+k));return e+=k,R},i=()=>{const p=n(),k=t.slice(e,e+p);return e+=p,k},c=p=>{const k=n(),R=new Array(k);for(let I=0;I<k;I++)R[I]=p();return R},h=()=>null,_=p=>{switch(p.type){case"str":return o();case"int":return s();case"float":return a();case"bool":return l();case"raw":return i();case"arr_str":return c(o);case"arr_int":return c(s);case"arr_float":return c(a);case"arr_bool":return c(l);case"arr_raw":return c(i);case"null":return h()}},b=t[0]===Z[0]&&t[1]===Z[1]&&t[2]===Z[2]&&t[3]===Z[3];if(e+=4,!b)throw new Error("Invalid magic number");if(n()!==et)throw new Error("Invalid version number");const f=o(8),A=tt[f];if(!A)throw new Error(`Unknown message name: ${f}`);const N={_name:f};for(const p of A.fields){const k=n();if(k===Ne){if(!p.isNullable)throw new Error(`${f}: Expect field ${p.name} to be non-nullable`);N[p.name]=null;continue}if(k!==nt[p.type])throw new Error(`${f}: Expect field ${p.name} to have type ${p.type}`);N[p.name]=_(p)}return N}function qt(t){const e=tt[t._name];if(!e)throw new Error(`Unknown message name: ${t._name}`);const r=[],n=d=>{const f=new ArrayBuffer(4);new DataView(f).setUint32(0,d,!0),r.push(new Uint8Array(f))},s=d=>{const f=new ArrayBuffer(4);new DataView(f).setInt32(0,d,!0),r.push(new Uint8Array(f))},a=d=>{const f=new ArrayBuffer(4);new DataView(f).setFloat32(0,d,!0),r.push(new Uint8Array(f))},l=d=>{n(d?1:0)},o=d=>{const f=new TextEncoder().encode(d);n(f.byteLength),r.push(f)},i=d=>{n(d.byteLength),r.push(d)},c=(d,f)=>{n(d.length);for(const A of d)f(A)};r.push(Z),n(et);{const d=new TextEncoder().encode(t._name);r.push(d)}for(const d of e.fields){const f=t[d.name];if(!d.isNullable&&f==null)throw new Error(`${t._name}: Expect field ${d.name} to be non-nullable`);if(f==null){n(Ne);continue}switch(n(nt[d.type]),d.type){case"str":o(f);break;case"int":s(f);break;case"float":a(f);break;case"bool":l(f);break;case"raw":i(f);break;case"arr_str":c(f,o);break;case"arr_int":c(f,s);break;case"arr_float":c(f,a);break;case"arr_bool":c(f,l);break;case"arr_raw":c(f,i);break}}const h=r.reduce((d,f)=>d+f.byteLength,0),_=new Uint8Array(h);let b=0;for(const d of r)_.set(d,b),b+=d.byteLength;return _}new TextDecoder;var Ae=/-(\d{5})-of-(\d{5})\.gguf(?:\?.*)?$/,Ee=t=>{const e=t.match(Ae);return e?{baseURL:t.replace(Ae,""),current:parseInt(e[1]),total:parseInt(e[2])}:{baseURL:t,current:1,total:1}},Dt=t=>{t.every(r=>!!r.name)&&t.length>1&&t.sort((n,s)=>{const a=Ee(n.name),l=Ee(s.name);return a.current-l.current})},Ot=t=>new Promise(e=>setTimeout(e,t)),Re=t=>typeof document>"u"?new URL(t,self.location.href).href:new URL(t,document.baseURI).href,xe=(t,e)=>Array(Math.max(e-String(t).length+1,0)).join("0")+t,ie=t=>t.reduce((e,r)=>e+r,0),le=t=>!!(t!=null&&t.startsWith),rt="mmproj.gguf",st="draft.gguf",Ce=t=>u(void 0,null,function*(){let e;try{e=yield Mt(t)}catch{return{role:"model"}}if(e.arch==="clip")return{role:"mmproj"};if(e.type==="adapter")return{role:"lora"};if(e.arch==="dflash")return{role:"draft",spec_type:"draft-dflash"};if(e.arch==="eagle3")return{role:"draft",spec_type:"draft-eagle3"};if(e.splitCount<=1){const r=new Set,n=new Set;for(const s of e.tensorNames){const a=s.match(/^blk\.(\d+)\.(nextn\.)?/);a&&(r.add(a[1]),a[2]&&n.add(a[1]))}if(n.size>0&&[...r].every(s=>n.has(s)))return{role:"draft",spec_type:"draft-mtp"}}return{role:"model"}}),zt=(t,e,...r)=>u(void 0,[t,e,...r],function*(n,s,a=[]){const l=[];let o=null,i=null;const c=[...a],h=(N,p)=>{if(i)throw new Error("More than one speculative draft model is given");i={blob:N,spec_type:p}};if(s){const N=yield Ce(s);h(s,N.role==="draft"?N.spec_type:"draft-simple")}for(const N of n){const p=yield Ce(N);if(p.role==="mmproj"){if(o)throw new Error("More than one mmproj file is given");o=N}else p.role==="lora"?c.push(N):p.role==="draft"?h(N,p.spec_type):l.push(N)}if(l.length===0)throw new Error("No model file is given");l.length===1&&l.splice(0,1,...yield St(l[0])),Dt(l);const _=l.map((N,p)=>({blob:N,name:`model-${xe(p+1,5)}-of-${xe(l.length,5)}.gguf`})),b=o?{blob:o,name:rt}:null,d=i,f=d?{blob:d.blob,name:st,spec_type:d.spec_type}:null,A=c.map((N,p)=>({blob:N,name:`lora-${p+1}.gguf`}));return{llm:_,mmproj:b,draft:f,loras:A,all:[..._,...b?[b]:[],...f?[{blob:f.blob,name:f.name}]:[],...A]}}),Pe=()=>(t=>u(void 0,null,function*(){try{return typeof MessageChannel<"u"&&new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)),WebAssembly.validate(t)}catch{return!1}}))(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,5,4,1,3,1,1,10,11,1,9,0,65,0,254,16,2,0,26,11])),Wt=()=>u(void 0,null,function*(){return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,8,1,6,0,6,64,25,11,11]))}),jt=()=>u(void 0,null,function*(){return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}),ae=()=>!!WebAssembly.Suspending,Fe=()=>!!navigator.gpu,at=()=>WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,15,1,13,0,65,0,253,15,65,0,253,15,253,128,2,11])),$t=()=>u(void 0,null,function*(){if(!(yield Wt()))throw new Error("WebAssembly runtime does not support exception handling");if(!(yield jt()))throw new Error("WebAssembly runtime does not support SIMD")}),ce=()=>!!navigator.userAgent.match(/Firefox\/([0-9\.]+)(?:\s|$)/),Bt=/^.*\.gguf(?:\?.*)?$/,Gt=t=>Bt.test(t),lt=()=>!!navigator.userAgent.match(/Version\/([0-9\._]+).*Mobile.*Safari.*/),ot=t=>{const e=URL.createObjectURL(le(t)?new Blob([t],{type:"text/javascript"}):t);return new Worker(e,{type:"module"})},Ht=t=>(...e)=>{let r=[],n,s;return r.push(new Promise((a,l)=>{n=a,s=l})),t(...e,(a,l,o)=>{if(o){s(o);return}n([a,l]),r.push(new Promise((i,c)=>{n=i,s=c}))}),(function(){return Me(this,null,function*(){let a;for(let l=0,o=!1;!o;l++)[a,o]=yield new J(r[l]),delete r[l],a!==void 0&&(yield a)})})()},re=t=>ae()||t,Jt=()=>!ae()||!at(),Te=16,Ie={autoMinSize:2.5*1024*1024*1024,mainMemMax:3584},ue="b12637-0b51bb2",Yt=`// Start the main llama.cpp
let wllamaMalloc;
let wllamaStart;
let wllamaAction;
let wllamaExit;
let wllamaDebug;
let wllamaRpcServe;

let Module = null;
let lastStack = '';
let isAborted = false;
let hasMultithread = false;

//////////////////////////////////////////////////////////////
// UTILS
//////////////////////////////////////////////////////////////

// send message back to main thread
const msg = (data, transfer) => postMessage(data, transfer);

// Convert CPP log into JS log
const cppLogToJSLog = (line) => {
  const matched = line.match(/@@(DEBUG|INFO|WARN|ERROR)@@(.*)/);
  return !!matched
    ? {
        level: (matched[1] === 'INFO' ? 'debug' : matched[1]).toLowerCase(),
        text: matched[2],
      }
    : { level: 'log', text: line };
};

const getHeapU8 = () => {
  const buffer = Module.wasmMemory.buffer;
  return new Uint8Array(buffer);
};

// Get module config that forwards stdout/err to main thread
const getWModuleConfig = (_argMainScriptBlob, wasmModule) => {
  var pathConfig = RUN_OPTIONS.pathConfig;
  var pthreadPoolSize = RUN_OPTIONS.nbThread;
  var argMainScriptBlob = _argMainScriptBlob;

  hasMultithread = pthreadPoolSize > 1;

  msg({
    verb: 'console.debug',
    args: [
      \`Multithread enabled: \${hasMultithread}, pthreadPoolSize: \${pthreadPoolSize}\`,
    ],
  });

  if (!pathConfig['wllama.wasm']) {
    throw new Error('"wllama.wasm" is missing in pathConfig');
  }
  return {
    noInitialRun: true,
    // wasm is compiled by main thread; onSuccess needs the module to share it with pthreads
    instantiateWasm: function (imports, onSuccess) {
      WebAssembly.instantiate(wasmModule, imports)
        .then((instance) => onSuccess(instance, wasmModule))
        .catch(handleError);
      return {};
    },
    print: function (text) {
      if (arguments.length > 1)
        text = Array.prototype.slice.call(arguments).join(' ');
      msg({ verb: 'console.log', args: [text] });
    },
    printErr: function (text) {
      if (arguments.length > 1)
        text = Array.prototype.slice.call(arguments).join(' ');
      if (text.startsWith('@@STACK@@')) {
        lastStack = text.slice('@@STACK@@'.length);
        return;
      }
      const logLine = cppLogToJSLog(text);
      msg({ verb: 'console.' + logLine.level, args: [logLine.text] });
    },
    locateFile: function (filename, basePath) {
      const p = pathConfig[filename];
      const truncate = (str) =>
        str.length > 128 ? \`\${str.substr(0, 128)}...\` : str;
      if (filename.match(/wllama\\.worker\\.js/)) {
        msg({
          verb: 'console.error',
          args: [
            '"wllama.worker.js" is removed from v2.2.1. Hint: make sure to clear browser\\'s cache.',
          ],
        });
      } else {
        msg({
          verb: 'console.debug',
          args: [\`Loading "\${filename}" from "\${truncate(p)}"\`],
        });
        return p;
      }
    },
    mainScriptUrlOrBlob: hasMultithread
      ? argMainScriptBlob
      : 'throw new Error("Multithreading is not enabled")',
    pthreadPoolSize: hasMultithread ? pthreadPoolSize : 0,
    wasmMemory: hasMultithread ? getWasmMemory() : null,
    onAbort: function (reason) {
      isAborted = true;
      rpcFailAll();
      // the reason can be an Error (for example a failed wasm instantiate)
      const message = reason?.message ?? String(reason);
      msg({ verb: 'signal.abort', args: ['abort', message, lastStack, null] });
    },
    onExit: function (code) {
      isAborted = true;
      const callstack = new Error().stack.toString();
      msg({
        verb: 'signal.abort',
        args: ['abort', 'exit(' + code + ')', callstack, null],
      });
    },
  };
};

// Get the memory to be used by wasm. (Only used in multi-thread mode)
// Because we have a weird OOM issue on iOS, we need to try some values
// See: https://github.com/emscripten-core/emscripten/issues/19144
//      https://github.com/godotengine/godot/issues/70621
const getWasmMemory = () => {
  let minBytes = 128 * 1024 * 1024;
  let maxBytes = 4096 * 1024 * 1024;
  let stepBytes = 128 * 1024 * 1024;
  while (maxBytes > minBytes) {
    try {
      const wasmMemory = new WebAssembly.Memory({
        initial: minBytes / 65536,
        maximum: maxBytes / 65536,
        shared: true,
      });
      return wasmMemory;
    } catch (e) {
      maxBytes -= stepBytes;
      continue; // retry
    }
  }
  throw new Error('Cannot allocate WebAssembly.Memory');
};

//////////////////////////////////////////////////////////////
// HEAPFS PATCH
//////////////////////////////////////////////////////////////

/**
 * By default, emscripten uses memfs. The way it works is by
 * allocating new Uint8Array in javascript heap. This is not good
 * because it requires files to be copied to wasm heap each time
 * a file is read.
 *
 * HeapFS is an alternative, which resolves this problem by
 * allocating space for file directly inside wasm heap. This
 * allows us to mmap without doing any copy.
 *
 * For llama.cpp, this is great because we use MAP_SHARED
 *
 * Ref: https://github.com/ngxson/wllama/pull/39
 * Ref: https://github.com/emscripten-core/emscripten/blob/main/src/library_memfs.js
 */

const fsNameToFile = {}; // map Name => File
const fsIdToFile = {}; // map ID => File
let currFileId = 0;

// Patch and redirect memfs calls to wllama
const patchHeapFS = () => {
  const m = Module;
  // save functions
  m.MEMFS.stream_ops._read = m.MEMFS.stream_ops.read;
  m.MEMFS.stream_ops._write = m.MEMFS.stream_ops.write;
  m.MEMFS.stream_ops._llseek = m.MEMFS.stream_ops.llseek;
  m.MEMFS.stream_ops._allocate = m.MEMFS.stream_ops.allocate;
  m.MEMFS.stream_ops._mmap = m.MEMFS.stream_ops.mmap;
  m.MEMFS.stream_ops._msync = m.MEMFS.stream_ops.msync;

  const patchStream = (stream) => {
    const name = stream.node.name;
    if (fsNameToFile[name]) {
      const f = fsNameToFile[name];
      const ptr = Number(f.ptr);
      stream.node.contents = getHeapU8().subarray(ptr, ptr + f.size);
      stream.node.usedBytes = f.size;
    }
  };

  // replace "read" functions
  m.MEMFS.stream_ops.read = function (
    stream,
    buffer,
    offset,
    length,
    position
  ) {
    patchStream(stream);
    return m.MEMFS.stream_ops._read(stream, buffer, offset, length, position);
  };
  m.MEMFS.ops_table.file.stream.read = m.MEMFS.stream_ops.read;

  // replace "llseek" functions
  m.MEMFS.stream_ops.llseek = function (stream, offset, whence) {
    patchStream(stream);
    return m.MEMFS.stream_ops._llseek(stream, offset, whence);
  };
  m.MEMFS.ops_table.file.stream.llseek = m.MEMFS.stream_ops.llseek;

  // replace "mmap" functions
  m.MEMFS.stream_ops.mmap = function (stream, length, position, prot, flags) {
    patchStream(stream);
    const name = stream.node.name;
    if (fsNameToFile[name]) {
      const f = fsNameToFile[name];
      const mmapPtr = f.ptr + position;
      return {
        ptr: mmapPtr,
        allocated: false,
      };
    } else {
      return m.MEMFS.stream_ops._mmap(stream, length, position, prot, flags);
    }
  };
  m.MEMFS.ops_table.file.stream.mmap = m.MEMFS.stream_ops.mmap;

  // mount FS
  m.FS.mkdir('/models');
  m.FS.mount(m.MEMFS, { root: '.' }, '/models');
};

// Allocate a new file in wllama heapfs, returns file ID
const heapfsAlloc = (name, size, allocBuffer) => {
  if (size < 1) {
    throw new Error('File size must be bigger than 0');
  }
  const m = Module;
  // >>> 0: a wasm32 pointer above 2GB arrives as a negative number
  const ptr = allocBuffer ? m.mmapAlloc(size) >>> 0 : 0;
  const file = {
    ptr: ptr,
    size: size,
    id: currFileId++,
  };
  fsIdToFile[file.id] = file;
  fsNameToFile[name] = file;
  return file.id;
};

// Add new file to wllama heapfs, return number of written bytes
const heapfsWrite = (id, buffer, offset) => {
  if (fsIdToFile[id]) {
    const { ptr, size } = fsIdToFile[id];
    const afterWriteByte = offset + buffer.byteLength;
    if (afterWriteByte > size) {
      throw new Error(
        \`File ID \${id} write out of bound, afterWriteByte = \${afterWriteByte} while size = \${size}\`
      );
    }
    getHeapU8().set(buffer, Number(ptr) + offset);
    return buffer.byteLength;
  } else {
    throw new Error(\`File ID \${id} not found in heapfs\`);
  }
};

//////////////////////////////////////////////////////////////
// ASYNC FILE READ
//////////////////////////////////////////////////////////////

let isAwaitReading = false;
let pendingReadPromise = null;
let pendingReadResolve = null;
let pendingReadReject = null;

const _stripModelsPrefix = (path) => path.replace(/^\\/?models\\//, '');

// reads are split in chunks of READ_CHUNK at most (postMessage cannot send an ArrayBuffer bigger than 2GB).
// Each chunk is a new ArrayBuffer, garbage once copied to the heap: small chunks keep that garbage small while loading.
// llama.cpp uploads the weights to the GPU and to rpc workers in reads of 1MB, one round trip to the main thread each,
// so sequential reads get a read-ahead that grows (8 times the read, then 4 times more each time) up to READ_CHUNK; other reads (small tensors, the loader jumps between them) get only what they ask for
const READ_CHUNK = 32 * 1024 * 1024;
let readAhead = null; // { name, offset, bytes }: the rest of the last chunk
let seqName = null; // the next sequential read is name at seqNext
let seqNext = -1;
let seqWindow = 0;

// Files of the OPFS cache are read with a sync access handle, straight into the heap: no Blob, no round trip to the main thread
// (12-25x faster on Android). It is opened when needed and closed after each wasm call, so the cache can change the file in between
const opfsFiles = {}; // name -> { path (in OPFS), size, access, failed }

// returns the number of bytes read, or -1 to read the Blob instead
const opfsRead = async (name, offset, req_size, out_ptr) => {
  const f = opfsFiles[name];
  if (!f || f.failed) return -1;
  try {
    if (!f.access) {
      let dir = await navigator.storage.getDirectory();
      for (const d of f.path.slice(0, -1))
        dir = await dir.getDirectoryHandle(d);
      const handle = await dir.getFileHandle(f.path[f.path.length - 1]);
      f.access = await handle.createSyncAccessHandle({ mode: 'read-only' });
      if (f.access.getSize() !== f.size) {
        throw new Error('the file in the cache changed');
      }
      if (!f.used) {
        f.used = true;
        msg({
          verb: 'console.debug',
          args: [\`Reading \${name} with an OPFS sync access handle\`],
        });
      }
    }
    return f.access.read(getHeapU8().subarray(out_ptr, out_ptr + req_size), {
      at: offset,
    });
  } catch (err) {
    // for example: another tab has the file open, or the browser does not have sync access handles
    f.failed = true;
    msg({
      verb: 'console.warn',
      args: [
        \`Cannot read \${name} with an OPFS sync access handle, reading the Blob instead: \${err}\`,
      ],
    });
    return -1;
  }
};

const opfsCloseAll = () => {
  for (const f of Object.values(opfsFiles)) {
    if (f.access) {
      try {
        f.access.close();
      } catch {}
      f.access = null;
    }
  }
};

// Called from EM_ASYNC_JS stub in cpp/wllama-patch.cpp (path is already a JS string)
const _wllama_js_file_read = async (path, offset, req_size, out_ptr) => {
  const name = _stripModelsPrefix(path);
  const n = await opfsRead(name, offset, req_size, out_ptr);
  if (n >= 0) return n;
  let total = 0;
  while (total < req_size) {
    const pos = offset + total;
    const left = req_size - total;
    const ra = readAhead;
    if (
      ra &&
      ra.name === name &&
      pos >= ra.offset &&
      pos < ra.offset + ra.bytes.length
    ) {
      const start = pos - ra.offset;
      const n = Math.min(left, ra.bytes.length - start);
      getHeapU8().set(ra.bytes.subarray(start, start + n), out_ptr + total);
      total += n;
      seqName = name;
      seqNext = pos + n;
      continue;
    }
    const sequential = name === seqName && pos === seqNext;
    seqWindow = sequential ? Math.max(seqWindow * 4, left * 8) : 0;
    const size = Math.min(READ_CHUNK, Math.max(left, seqWindow));
    const bytes = await readFileBytes(name, pos, size);
    const n = Math.min(left, bytes.length);
    getHeapU8().set(bytes.subarray(0, n), out_ptr + total);
    total += n;
    readAhead = bytes.length > n ? { name, offset: pos, bytes } : null;
    seqName = name;
    seqNext = pos + n;
    if (n < left && bytes.length < size) break; // end of file
  }
  return total;
};

const readFileBytes = async (name, offset, req_size) => {
  pendingReadPromise = new Promise((res, rej) => {
    pendingReadResolve = res;
    pendingReadReject = rej;
  });
  isAwaitReading = true;

  postMessage({ verb: 'fs.read_req', args: [name, offset, req_size] });

  let data;
  try {
    data = await pendingReadPromise;
  } finally {
    isAwaitReading = false;
    pendingReadPromise = null; // do not keep the read buffer alive
    pendingReadResolve = null;
    pendingReadReject = null;
  }
  return new Uint8Array(data);
};

//////////////////////////////////////////////////////////////
// MAIN CODE
//////////////////////////////////////////////////////////////

const callWrapper = (name, ret, args, isAsync) => {
  const fn = Module.cwrap(
    name,
    ret,
    args,
    isAsync ? { async: true } : undefined
  );
  return async (action, req) => {
    // console.log(\`Calling \${name} with action:\`, action, 'and req:', req);
    let result;
    try {
      if (args.length === 2) {
        result = isAsync ? await fn(action, req) : fn(action, req);
      } else {
        result = fn();
      }
    } catch (ex) {
      console.error(ex);
      throw ex;
    }
    return result;
  };
};

// re-entering the wasm while a call is suspended (JSPI / asyncify) corrupts its state, so only one call runs at a time and the rest wait in the queue
let wasmCallBusy = false;
const wasmCallQueue = [];

const runWasmCall = async (callbackId, fn) => {
  if (isAborted) {
    // the wasm is dead, fail fast instead of calling into it
    msg({ callbackId, err: 'wllama has crashed, please reload the module' });
    return;
  }
  if (wasmCallBusy) {
    wasmCallQueue.push({ callbackId, fn });
    return;
  }
  wasmCallBusy = true;
  try {
    await fn();
  } finally {
    opfsCloseAll();
    wasmCallBusy = false;
    if (isAborted) {
      // do not touch the wasm again after it aborted; the main thread already rejected the queued tasks
      wasmCallQueue.length = 0;
    } else {
      const next = wasmCallQueue.shift();
      if (next) runWasmCall(next.callbackId, next.fn);
    }
  }
};

const runAction = async (data) => {
  const { args, callbackId } = data;
  const argAction = args[0];
  const argEncodedMsg = args[1];
  try {
    // >>> 0: a wasm32 pointer above 2GB arrives as a negative number
    const inputPtr = (await wllamaMalloc(argEncodedMsg.byteLength, 0)) >>> 0;
    // copy data to wasm heap
    const inputBuffer = new Uint8Array(
      getHeapU8().buffer,
      Number(inputPtr),
      argEncodedMsg.byteLength
    );
    inputBuffer.set(argEncodedMsg, 0);
    const outputPtr = (await wllamaAction(argAction, inputPtr)) >>> 0;
    if (!Number(outputPtr)) {
      msg({
        callbackId,
        err: \`Action "\${argAction}" failed, see the native log\`,
      });
      return;
    }
    // length of output buffer is written at the first 4 bytes of input buffer
    const outputLen = new Uint32Array(
      getHeapU8().buffer,
      Number(inputPtr),
      1
    )[0];
    // copy the output buffer to JS heap
    const outputBuffer = new Uint8Array(outputLen);
    const outputSrcView = new Uint8Array(
      getHeapU8().buffer,
      Number(outputPtr),
      outputLen
    );
    outputBuffer.set(outputSrcView, 0); // copy it
    msg({ callbackId, result: outputBuffer }, [outputBuffer.buffer]);
  } catch (err) {
    handleError(err);
  }
};

function handleError(err) {
  // If WASM already aborted, onAbort already sent signal.abort; skip to avoid
  // re-reporting the resulting WebAssembly.RuntimeError as a JS exception.
  if (isAborted) return;

  const message = err ? err.message || String(err) : 'Unknown error';
  const stack = err ? err.stack || String(err) : '';
  msg({
    verb: 'signal.abort',
    args: ['exception', message, stack, err],
  });
}

onmessage = async (e) => {
  if (!e.data) return;
  const { verb, args, callbackId } = e.data;

  // fs.read_res arrives while wasm is JSPI-suspended; resolve the pending promise.
  if (verb === 'fs.read_res') {
    if (pendingReadResolve) {
      pendingReadResolve(args[0]);
    }
    return;
  }

  // Guard: while awaiting a file read, reject any other incoming task.
  if (isAwaitReading) {
    if (callbackId) {
      msg({
        callbackId,
        err: 'Worker is suspended waiting for file data (JSPI)',
      });
    }
    return;
  }

  if (!callbackId) {
    msg({ verb: 'console.error', args: ['callbackId is required', e.data] });
    return;
  }

  if (verb === 'module.init') {
    const argMainScriptBlob = args[0];
    const argUseAsyncFile = args[1];
    const argWasmModule = args[2];
    const argRpc = args[3]; // { env, channels } of the rpc workers
    try {
      Module = getWModuleConfig(argMainScriptBlob, argWasmModule);
      if (argRpc) {
        rpcSetChannels(argRpc.channels);
        // ggml-rpc does its I/O in a thread per server: send the channels to the pthread workers, and add one thread per server (the exception to the pool size rule, see README-dev.md)
        const BaseWorker = self.Worker;
        self.Worker = class extends BaseWorker {
          constructor(...a) {
            super(...a);
            this.postMessage({ cmd: 'wllamaRpc', channels: argRpc.channels });
          }
        };
        if (Module.pthreadPoolSize) {
          Module.pthreadPoolSize += argRpc.channels.length;
        }
      }
      Module.preRun = () => {
        if (argUseAsyncFile) {
          Module.ENV['USE_ASYNC_FILE'] = '1';
        }
        Object.assign(Module.ENV, argRpc?.env ?? {});
      };
      Module.onRuntimeInitialized = () => {
        // async call once module is ready
        // init FS
        patchHeapFS();
        // init cwrap
        const pointer = 'number';
        // TODO: note sure why emscripten cannot bind if there is only 1 argument
        wllamaMalloc = callWrapper('wllama_malloc', pointer, [
          'number',
          pointer,
        ]);
        wllamaStart = callWrapper('wllama_start', 'string', [], true);
        wllamaAction = callWrapper(
          'wllama_action',
          pointer,
          ['string', pointer],
          true
        );
        wllamaExit = callWrapper('wllama_exit', 'string', []);
        wllamaDebug = callWrapper('wllama_debug', 'string', []);
        wllamaRpcServe = Module.cwrap(
          'wllama_rpc_serve',
          null,
          ['number', 'number'],
          { async: true }
        );
        msg({ callbackId, result: null });
      };
      wModuleInit();
    } catch (err) {
      handleError(err);
    }
    return;
  }

  if (verb === 'fs.alloc') {
    const argFilename = args[0];
    const argSize = args[1];
    const argAllocBuffer = args[2];
    if (args[3]) {
      opfsFiles[argFilename] = {
        path: args[3],
        size: argSize,
        access: null,
        failed: false,
      };
    }
    try {
      // create blank file
      const emptyBuffer = new ArrayBuffer(0);
      Module['FS_createDataFile'](
        '/models',
        argFilename,
        emptyBuffer,
        true,
        true,
        true
      );
      // alloc data on heap
      const fileId = heapfsAlloc(argFilename, argSize, argAllocBuffer);
      msg({ callbackId, result: { fileId } });
    } catch (err) {
      handleError(err);
    }
    return;
  }

  if (verb === 'fs.write') {
    const argFileId = args[0];
    const argBuffer = args[1];
    const argOffset = args[2];
    try {
      const writtenBytes = heapfsWrite(argFileId, argBuffer, argOffset);
      msg({ callbackId, result: { writtenBytes } });
    } catch (err) {
      handleError(err);
    }
    return;
  }

  // rpc worker: serve the CPU backend to the main wasm, this call never returns
  if (verb === 'rpc.serve') {
    const [port, nThreads] = args;
    msg({ callbackId, result: null });
    wllamaRpcServe(port, nThreads).catch((err) => {
      rpcFailAll();
      handleError(err);
    });
    return;
  }

  if (verb === 'wllama.start') {
    await runWasmCall(callbackId, async () => {
      try {
        const result = await wllamaStart();
        msg({ callbackId, result });
      } catch (err) {
        handleError(err);
      }
    });
    return;
  }

  if (verb === 'wllama.action') {
    await runWasmCall(callbackId, () => runAction(e.data));
    return;
  }

  if (verb === 'wllama.exit') {
    await runWasmCall(callbackId, async () => {
      try {
        const result = await wllamaExit();
        msg({ callbackId, result });
      } catch (err) {
        handleError(err);
      }
    });
    return;
  }

  if (verb === 'wllama.debug') {
    await runWasmCall(callbackId, async () => {
      try {
        const result = await wllamaDebug();
        msg({ callbackId, result });
      } catch (err) {
        handleError(err);
      }
    });
    return;
  }
};
`,Kt=`let accessHandle;
let fileHandler;
let writePos = 0;
let abortController = new AbortController();

// keep the first \`offset\` bytes, the next writes go after them
async function openFile(filename, offset = 0) {
  const opfsRoot = await navigator.storage.getDirectory();
  const cacheDir = await opfsRoot.getDirectoryHandle('cache', { create: true });
  fileHandler = await cacheDir.getFileHandle(filename, { create: true });
  accessHandle = await fileHandler.createSyncAccessHandle();
  accessHandle.truncate(offset);
  writePos = offset;
}

async function writeFile(buf) {
  await writeFileAt(buf, writePos);
  writePos += buf.byteLength;
}

async function writeFileAt(buf, pos) {
  let n;
  try {
    n = accessHandle.write(buf, { at: pos });
  } catch (e) {
    // iOS Safari can close the handle in the middle of a download, open a new one and try once more
    if (e?.name !== 'InvalidStateError') throw e;
    accessHandle = await fileHandler.createSyncAccessHandle();
    n = accessHandle.write(buf, { at: pos });
  }
  // Chrome stops a file at 2000MB in an incognito window, the write returns a wrong count instead of throwing
  if (n !== buf.byteLength) {
    throw new DOMException(
      \`Cannot write past \${pos} bytes, the storage is full\`,
      'QuotaExceededError'
    );
  }
}

async function closeFile() {
  accessHandle.flush();
  accessHandle.close();
}

async function writeTextFile(filename, str) {
  await openFile(filename);
  await writeFile(new TextEncoder().encode(str));
  await closeFile();
}

const throttled = (func, delay) => {
  let lastRun = 0;
  return (...args) => {
    const now = Date.now();
    if (now - lastRun > delay) {
      lastRun = now;
      func.apply(null, args);
    }
  };
};

const assertNonNull = (val) => {
  if (val === null || val === undefined) {
    throw new Error('OPFS Worker: Assertion failed');
  }
};

// respond to main thread
const resOK = () => postMessage({ ok: true });
const resProgress = (loaded, total) =>
  postMessage({ progress: { loaded, total } });
const resErr = (err) => postMessage({ err });

onmessage = async (e) => {
  try {
    if (!e.data) return;

    /**
     * @param {Object} e.data
     *
     * Fine-control FS actions:
     * - { action: 'open', filename: 'string', offset: number }
     * - { action: 'write', buf: ArrayBuffer }
     * - { action: 'close' }
     *
     * Simple write API:
     * - { action: 'write-simple', filename: 'string', buf: ArrayBuffer }
     *
     * Download API:
     * - { action: 'download', url: 'string', filename: 'string', options: Object, metadataFileName: 'string' }
     * - { action: 'download-abort' }
     */
    const {
      action,
      filename,
      buf,
      url,
      options,
      metadataFileName,
      metadataAdditional,
    } = e.data;

    if (action === 'open') {
      assertNonNull(filename);
      await openFile(filename, e.data.offset ?? 0);
      return resOK();
    } else if (action === 'write') {
      assertNonNull(buf);
      await writeFile(buf);
      return resOK();
    } else if (action === 'write-at') {
      assertNonNull(buf);
      await writeFileAt(buf, e.data.pos);
      return resOK();
    } else if (action === 'close') {
      await closeFile();
      return resOK();
    } else if (action === 'write-simple') {
      assertNonNull(filename);
      assertNonNull(buf);
      await openFile(filename);
      await writeFile(buf);
      await closeFile();
      return resOK();
    } else if (action === 'download') {
      assertNonNull(url);
      assertNonNull(filename);
      assertNonNull(metadataFileName);
      assertNonNull(options);
      assertNonNull(options.aborted);
      abortController = new AbortController();
      if (options.aborted) abortController.abort();
      const response = await fetch(url, {
        ...options,
        signal: abortController.signal,
      });
      const contentLength = response.headers.get('content-length');
      const etag = (response.headers.get('etag') || '').replace(
        /[^A-Za-z0-9]/g,
        ''
      );
      const total = parseInt(contentLength, 10);
      const reader = response.body.getReader();
      await openFile(filename);
      let loaded = 0;
      const throttledProgress = throttled(resProgress, 100);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        loaded += value.byteLength;
        await writeFile(value);
        throttledProgress(loaded, total);
      }
      resProgress(total, total); // 100% done
      await closeFile();
      // make sure this is in-sync with CacheEntryMetadata
      await writeTextFile(
        metadataFileName,
        JSON.stringify({
          originalURL: url,
          originalSize: total,
          etag,
          ...metadataAdditional,
        })
      );
      return resOK();
    } else if (action === 'download-abort') {
      if (abortController) {
        abortController.abort();
      }
      return;
    }

    throw new Error('OPFS Worker: Invalid action', e.data);
  } catch (err) {
    return resErr(err);
  }
};
`,Vt=`// Firefox resolves WebGPU promises (onSubmittedWorkDone, mapAsync) only on a 100 ms timer: https://bugzilla.mozilla.org/show_bug.cgi?id=1870699
// A read back of a WebGPU canvas makes Firefox poll the device at once, and the poll also resolves our pending promises.
// So after each wait starts, we draw a 1x1 WebGPU canvas into a 2D canvas. See "Patches" in README-dev.md
(() => {
  if (
    typeof GPUAdapter === 'undefined' ||
    !/Firefox\\//.test(navigator.userAgent)
  ) {
    return;
  }

  let device = null;
  let gpuCanvas = null;
  let gpuCtx = null;
  let ctx2d = null;

  const requestDevice = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...args) {
    device = await requestDevice.apply(this, args);
    return device;
  };

  const poll = () => {
    if (!device) {
      return;
    }
    try {
      if (!gpuCanvas) {
        gpuCanvas = new OffscreenCanvas(1, 1);
        gpuCtx = gpuCanvas.getContext('webgpu');
        gpuCtx.configure({
          device,
          format: navigator.gpu.getPreferredCanvasFormat(),
          alphaMode: 'opaque',
        });
        ctx2d = new OffscreenCanvas(1, 1).getContext('2d');
      }
      // without new work on the canvas, Firefox gives the last frame and does not poll
      const encoder = device.createCommandEncoder();
      encoder
        .beginRenderPass({
          colorAttachments: [
            {
              view: gpuCtx.getCurrentTexture().createView(),
              loadOp: 'clear',
              storeOp: 'store',
            },
          ],
        })
        .end();
      device.queue.submit([encoder.finish()]);
      ctx2d.drawImage(gpuCanvas, 0, 0);
    } catch (e) {
      // stop polling, the waits use the 100 ms timer again
      console.warn('wllama: WebGPU poll patch disabled:', e);
      device = null;
    }
  };

  const onSubmittedWorkDone = GPUQueue.prototype.onSubmittedWorkDone;
  GPUQueue.prototype.onSubmittedWorkDone = function (...args) {
    const promise = onSubmittedWorkDone.apply(this, args);
    poll();
    return promise;
  };

  const mapAsync = GPUBuffer.prototype.mapAsync;
  GPUBuffer.prototype.mapAsync = function (...args) {
    const promise = mapAsync.apply(this, args);
    poll();
    return promise;
  };
})();
`,Ue=`// transport for ggml-rpc between wasm instances, see cpp/wllama-rpc-transport.cpp
// this code runs in the main worker and in the pthread workers: on the client, ggml-rpc does its I/O in its own thread

// a channel links the client wasm to one server wasm, see cpp/wllama-rpc-transport.cpp
// int32 header: connection id, closed connection id, head and tail of the client->server and server->client rings,
// accepted connection id, and a flag set when the server is gone
const RPC_CONN = 0;
const RPC_CLOSED = 1;
const RPC_RING_IDX = [2, 3, 4, 5];
const RPC_ACCEPTED = 6;
const RPC_FAILED = 7;
const RPC_HEADER_BYTES = 64;
const RPC_WAIT_MS = 100;
const rpcChannels = {}; // port -> channel

// main worker: Module.wasmMemory; pthread worker: the emscripten global wasmMemory
const rpcHeapU8 = () =>
  new Uint8Array(
    (typeof wasmMemory !== 'undefined' ? wasmMemory : Module.wasmMemory).buffer
  );

const rpcSetChannels = (channels) => {
  for (const { port, sab, role } of channels) {
    const cap = (sab.byteLength - RPC_HEADER_BYTES) / 2; // power of 2
    const c2s = {
      head: 2,
      tail: 3,
      data: new Uint8Array(sab, RPC_HEADER_BYTES, cap),
    };
    const s2c = {
      head: 4,
      tail: 5,
      data: new Uint8Array(sab, RPC_HEADER_BYTES + cap, cap),
    };
    rpcChannels[port] = {
      hdr: new Int32Array(sab, 0, RPC_HEADER_BYTES / 4),
      cap,
      tx: role === 'client' ? c2s : s2c,
      rx: role === 'client' ? s2c : c2s,
      served: 0,
    };
  }
};

const rpcIsOpen = (ch, conn) =>
  Atomics.load(ch.hdr, RPC_CONN) === conn &&
  Atomics.load(ch.hdr, RPC_CLOSED) !== conn &&
  Atomics.load(ch.hdr, RPC_FAILED) === 0;

const rpcWakeAll = (hdr) => {
  for (const i of [RPC_CONN, ...RPC_RING_IDX, RPC_ACCEPTED]) {
    Atomics.notify(hdr, i);
  }
};

const _wllama_rpc_has = (port) => (rpcChannels[port] ? 1 : 0);

// server: wait for the next connection from the client
// the previous connection is done here, so the rings are reset here and not by the client:
// otherwise the server could still read the new connection's data for the previous one
const _wllama_rpc_accept = (port) => {
  const ch = rpcChannels[port];
  if (!ch) return 0;
  while (true) {
    const conn = Atomics.load(ch.hdr, RPC_CONN);
    if (conn > ch.served) {
      ch.served = conn;
      for (const i of RPC_RING_IDX) Atomics.store(ch.hdr, i, 0);
      Atomics.store(ch.hdr, RPC_ACCEPTED, conn);
      Atomics.notify(ch.hdr, RPC_ACCEPTED);
      return conn;
    }
    Atomics.wait(ch.hdr, RPC_CONN, conn, RPC_WAIT_MS);
  }
};

// client: start a new connection, and wait for the server to accept it (it resets the rings)
const _wllama_rpc_connect = (port) => {
  const ch = rpcChannels[port];
  if (!ch) return 0;
  const conn = Atomics.add(ch.hdr, RPC_CONN, 1) + 1;
  // the server can be waiting for data of the previous connection
  rpcWakeAll(ch.hdr);
  while (true) {
    if (Atomics.load(ch.hdr, RPC_FAILED) !== 0) return 0;
    const accepted = Atomics.load(ch.hdr, RPC_ACCEPTED);
    // a newer connection was accepted: this one is already closed
    if (accepted >= conn) return accepted === conn ? conn : 0;
    Atomics.wait(ch.hdr, RPC_ACCEPTED, accepted, RPC_WAIT_MS);
  }
};

// head and tail count bytes and wrap at 2^31, (head - tail) | 0 is still the used size
const _wllama_rpc_send = (port, conn, ptr, size) => {
  const ch = rpcChannels[port];
  const { hdr, cap, tx } = ch;
  let done = 0;
  while (done < size) {
    if (!rpcIsOpen(ch, conn)) return 0;
    const head = Atomics.load(hdr, tx.head);
    const tail = Atomics.load(hdr, tx.tail);
    const free = cap - ((head - tail) | 0);
    if (free === 0) {
      Atomics.wait(hdr, tx.tail, tail, RPC_WAIT_MS);
      continue;
    }
    const pos = head & (cap - 1);
    const n = Math.min(free, size - done, cap - pos);
    tx.data.set(rpcHeapU8().subarray(ptr + done, ptr + done + n), pos);
    Atomics.store(hdr, tx.head, (head + n) | 0);
    Atomics.notify(hdr, tx.head);
    done += n;
  }
  return 1;
};

const _wllama_rpc_recv = (port, conn, ptr, size) => {
  const ch = rpcChannels[port];
  const { hdr, cap, rx } = ch;
  let done = 0;
  while (done < size) {
    const head = Atomics.load(hdr, rx.head);
    const tail = Atomics.load(hdr, rx.tail);
    const used = (head - tail) | 0;
    if (used === 0) {
      if (!rpcIsOpen(ch, conn)) return 0;
      Atomics.wait(hdr, rx.head, head, RPC_WAIT_MS);
      continue;
    }
    const pos = tail & (cap - 1);
    const n = Math.min(used, size - done, cap - pos);
    rpcHeapU8().set(rx.data.subarray(pos, pos + n), ptr + done);
    Atomics.store(hdr, rx.tail, (tail + n) | 0);
    Atomics.notify(hdr, rx.tail);
    done += n;
  }
  return 1;
};

const _wllama_rpc_close = (port, conn) => {
  const ch = rpcChannels[port];
  if (!ch) return;
  Atomics.store(ch.hdr, RPC_CLOSED, conn);
  rpcWakeAll(ch.hdr);
};

// server: the wasm failed, so the client fails its pending and next calls instead of waiting forever
const rpcFailAll = () => {
  for (const ch of Object.values(rpcChannels)) {
    Atomics.store(ch.hdr, RPC_FAILED, 1);
    rpcWakeAll(ch.hdr);
  }
};

// pthread workers get the channels as their first message, see the Worker wrapper in llama-cpp.js
self.addEventListener('message', (e) => {
  if (e.data?.cmd === 'wllamaRpc') {
    rpcSetChannels(e.data.channels);
    e.stopImmediatePropagation();
  }
});
`,it=new WeakMap,Qt=t=>it.get(t),Xt=class{isSupported(){var t;return typeof navigator<"u"&&"storage"in navigator&&!!((t=navigator.storage)!=null&&t.getDirectory)}read(t){return u(this,null,function*(){try{const n=yield(yield(yield te()).getFileHandle(t)).getFile();return it.set(n,[ct,t]),n}catch{return null}})}write(t,e,r,n=0){return u(this,null,function*(){const s=yield Le(t,n),a=e.getReader();try{for(;;){const{done:l,value:o}=yield a.read();if(l)break;yield s.write(o)}}finally{yield s.close()}})}canWriteAt(){return!0}openWriter(t,e){return u(this,null,function*(){const r=yield Le(t,e);let n=Promise.resolve();const s=a=>n=n.then(a,a);return{write:(a,l)=>s(()=>r.writeAt(a,l)),close:()=>s(()=>r.close())}})}getSize(t){return u(this,null,function*(){try{return(yield(yield(yield te()).getFileHandle(t)).getFile()).size}catch{return-1}})}list(){return u(this,null,function*(){const t=yield te(),e=[];try{for(var r=Je(t.entries()),n,s,a;n=!(s=yield r.next()).done;n=!1){const[l,o]=s.value;if(o.kind==="file"){const i=yield o.getFile();e.push({key:l,size:i.size})}}}catch(l){a=[l]}finally{try{n&&(s=r.return)&&(yield s.call(r))}finally{if(a)throw a[0]}}return e})}delete(t){return u(this,null,function*(){try{yield(yield te()).removeEntry(t)}catch(e){if((e==null?void 0:e.name)!=="NotFoundError")throw e}})}},ct="cache";function te(){return u(this,null,function*(){return(yield navigator.storage.getDirectory()).getDirectoryHandle(ct,{create:!0})})}function Le(t,e){return u(this,null,function*(){const r=ot(Kt);let n,s;r.onmessage=l=>{l.data.ok?n(null):l.data.err&&s(l.data.err)},r.onerror=l=>{var o;return s==null?void 0:s((o=l.message)!=null?o:l)};const a=l=>new Promise((o,i)=>{n=o,s=i,r.postMessage(l,lt()?void 0:{transfer:"buf"in l&&l.buf?[l.buf.buffer]:[]})});return yield a({action:"open",filename:t,offset:e}),{write:l=>a({action:"write",buf:l}),writeAt:(l,o)=>a({action:"write-at",buf:o,pos:l}),close:()=>u(this,null,function*(){yield a({action:"close"}),r.terminate()})}})}var Zt="fs.read_req",qe="wllama_js",en=`
if (!WebAssembly.Suspending) {
  // JSPI not available - stubs that keep the import/export tables valid.
  // Suspending wraps imports: identity is fine since async imports won't be called.
  WebAssembly.Suspending = function (fn) {
    // console.log(fn.toString());
    return fn;
  };
  // promising wraps exports: must return a Promise so ccall's ret.then() works.
  WebAssembly.promising = function (fn) {
    return function (...args) {
      try {
        return Promise.resolve(fn(...args));
      } catch (e) {
        return Promise.reject(e);
      }
    };
  };
}
`,de=class{constructor(t,e,r,n){m(this,"resources"),m(this,"logger"),m(this,"suppressNativeLog"),m(this,"taskQueue",[]),m(this,"taskId",1),m(this,"resultQueue",[]),m(this,"busy",!1),m(this,"exited",!1),m(this,"exitCtrl",new AbortController),m(this,"worker"),m(this,"multiThread"),m(this,"nbThread"),m(this,"useAsyncFile"),m(this,"fileBlobs",new Map),this.resources=t,this.nbThread=e,this.multiThread=e>0,this.logger=n,this.suppressNativeLog=r,this.useAsyncFile=re(t.compat)}compileWasm(){return u(this,null,function*(){const t=this.resources.wasmPath,e=()=>fetch(t,{credentials:"same-origin",signal:this.exitCtrl.signal});if(typeof WebAssembly.compileStreaming=="function")try{return yield WebAssembly.compileStreaming(e())}catch(n){this.throwIfExited(),this.logger.warn(`wasm streaming compile failed: ${n}; falling back to ArrayBuffer instantiation`)}const r=yield e();if(!r.ok)throw new Error(`Failed to fetch wasm from ${t}`);return yield WebAssembly.compile(yield r.arrayBuffer())})}getModuleCode(t){return u(this,null,function*(){let e;if(this.resources.jsPath)if(this.resources.jsPath.code)e=this.resources.jsPath.code;else if(le(this.resources.jsPath)){const r=yield fetch(this.resources.jsPath,{signal:this.exitCtrl.signal});if(!r.ok)throw new Error(`Failed to fetch worker code from ${this.resources.jsPath}`);e=yield r.text()}else throw new Error("No JS code provided for worker");else return this.getEmbeddedModuleCode(t);return e.includes("var Module")?e:(this.logger.warn('The worker JS has no emscripten code, using the JS embedded in the wasm file. The "worker" option of setCompat() is no longer needed.'),this.getEmbeddedModuleCode(t))})}getEmbeddedModuleCode(t){const e=WebAssembly.Module.customSections(t,qe);if(e.length===0)throw new Error(`The wasm file "${this.resources.wasmPath}" does not contain the JS code ("${qe}" section). Make sure the wasm file comes from the same version of wllama.`);return new TextDecoder().decode(e[0])}throwIfExited(){if(this.exited)throw new g("The model was unloaded","model_not_loaded")}moduleInit(t,e){return u(this,null,function*(){let r,n;try{r=yield this.compileWasm(),n=en+(yield this.getModuleCode(r))}catch(c){throw this.throwIfExited(),c}this.throwIfExited(),this.resources.noWebGPU&&(n='try{Object.defineProperty(WorkerNavigator.prototype,"gpu",{get:()=>({requestAdapter:async()=>null})});}catch(e){}'+n);let s=n.replace("var Module","var ___Module");const a={pathConfig:{"wllama.wasm":this.resources.wasmPath},nbThread:this.nbThread,compat:this.resources.compat},l=[`const RUN_OPTIONS = ${JSON.stringify(a)};`,Vt,`function wModuleInit() { ${s}; return Module; }`,Ue,Yt].join(`;

`);this.worker=ot(l),this.worker.onmessage=this.onRecvMsg.bind(this),this.worker.onerror=this.logger.error;const o=yield this.pushTask({verb:"module.init",args:[new Blob([Ue,`;
`,n],{type:"text/javascript"}),this.useAsyncFile,r,e],callbackId:this.taskId++}),i=[];for(const c of t){const h=!this.useAsyncFile,_=yield this.fileAlloc(c.name,c.blob.size,h,this.useAsyncFile?Qt(c.blob):void 0);i.push(M({id:_},c)),this.useAsyncFile&&this.fileBlobs.set(c.name,c.blob)}return this.useAsyncFile||(yield Promise.all(i.map(c=>this.fileWrite(c.id,c.blob)))),o})}wllamaStart(){return u(this,null,function*(){const t=yield this.pushTask({verb:"wllama.start",args:[],callbackId:this.taskId++});return this.parseResult(t)})}wllamaAction(t,e){return u(this,null,function*(){const r=qt(e),n=yield this.pushTask({verb:"wllama.action",args:[t,r],callbackId:this.taskId++}),s=Lt(n);if(s._name==="erro_evt")throw new g(s.message,"inference_error");return s})}wllamaExit(){return u(this,null,function*(){this.worker&&this.worker.terminate(),this.exited=!0,this.exitCtrl.abort(),this.rejectAll(new g("The model was unloaded","model_not_loaded"))})}rpcServe(t,e){return u(this,null,function*(){yield this.pushTask({verb:"rpc.serve",args:[t,e],callbackId:this.taskId++})})}wllamaDebug(){return u(this,null,function*(){const t=yield this.pushTask({verb:"wllama.debug",args:[],callbackId:this.taskId++});return JSON.parse(t)})}fileAlloc(t,e,r,n){return u(this,null,function*(){return(yield this.pushTask({verb:"fs.alloc",args:[t,e,r,n],callbackId:this.taskId++})).fileId})}fileWrite(t,e){return u(this,null,function*(){const r=e.stream().getReader();let n=0;for(;;){const{done:s,value:a}=yield r.read();if(s)break;const l=a.byteLength;yield this.pushTask({verb:"fs.write",args:[t,a,n],callbackId:this.taskId++},[a.buffer]),n+=l}})}fileReadResponse(t,e,r){return u(this,null,function*(){var n;try{const s=this.fileBlobs.get(t);if(!s)throw new Error(`blob not found for name="${t}"`);const l=yield s.slice(e,e+r).arrayBuffer();this.worker.postMessage({verb:"fs.read_res",args:[l]},{transfer:[l]})}catch(s){this.logger.error("fileReadResponse failed, terminating worker:",s),(n=this.worker)==null||n.terminate(),this.worker=void 0,this.abort(`File read failed: ${s}`,s.stack||"")}})}parseResult(t){const e=JSON.parse(t);if(e&&e.error)throw new Be("Unknown error, please see console.log","");return e}pushTask(t,e){return new Promise((r,n)=>{if(this.exited){n(new g("The model was unloaded","model_not_loaded"));return}this.taskQueue.push({resolve:r,reject:n,param:t,buffers:e}),this.runTaskLoop()})}runTaskLoop(){return u(this,null,function*(){var t;if(!this.busy){for(this.busy=!0;;){const e=this.taskQueue.shift();if(!e)break;this.resultQueue.push(e),this.worker.postMessage(e.param,lt()?void 0:{transfer:(t=e.buffers)!=null?t:[]})}this.busy=!1}})}onRecvMsg(t){if(!t.data)return;const{verb:e,args:r}=t.data;if(e&&e.startsWith("console.")){if(this.suppressNativeLog)return;e.endsWith("debug")&&this.logger.debug(...r),e.endsWith("log")&&this.logger.log(...r),e.endsWith("warn")&&this.logger.warn(...r),e.endsWith("error")&&this.logger.error(...r);return}else if(e==="signal.abort"){const[l,o,i,c]=r;c&&this.logger.error(c);let h="",_=String(o).replace("Build with -sASSERTIONS for more info.","");l==="abort"?(_=`(ABORT) ${_}`,h=i.replace(/\|/g,`
`)):l==="exception"&&(h=i),this.logger.error(`Stack trace (${l}):
`+h),this.abort(_,h);return}if(e===Zt){const[l,o,i]=r;this.fileReadResponse(l,o,i).catch(()=>{});return}const{callbackId:n,result:s,err:a}=t.data;if(n){const l=this.resultQueue.findIndex(o=>o.param.callbackId===n);if(l!==-1){const o=this.resultQueue.splice(l,1)[0];a?o.reject(a):o.resolve(s)}else this.logger.error(`Cannot find waiting task with callbackId = ${n}`)}}abort(t,e){this.rejectAll(new Be(t.length==0?"(unknown error)":t,e))}rejectAll(t){for(;this.resultQueue.length>0;){const e=this.resultQueue.pop();if(!e)break;e.reject(t)}for(;this.taskQueue.length>0;){const e=this.taskQueue.pop();if(!e)break;e.reject(t)}}},be="https://huggingface.co",tn=["Q4_K_M","Q8_0"];function nn(t,e){return u(this,null,function*(){var r;const n=`${be}/api/models/${t}/tree/main?recursive=true`,s={Accept:"application/json"};e&&(s.Authorization=`Bearer ${e}`);const a=yield fetch(n,{headers:s});if(!a.ok){let l=a.statusText;try{l=(r=(yield a.json()).error)!=null?r:l}catch{}throw new Error(`HF API error (${a.status}): ${l}`)}return a.json()})}function he(t,e){const r=e.match(/^(.+)-(\d{5})-of-(\d{5})\.gguf$/i);if(!r)return e;const n=`${r[1]}-00001-of-${r[3]}.gguf`;return t.some(s=>s.path===n)?n:e}function De(t,e,r){const n=t.filter(s=>{if(s.type!=="file"||!s.path.toLowerCase().endsWith(".gguf"))return!1;const a=s.path.toLowerCase().includes("mmproj");return r?a:!a});if(n.length===0)return null;if(e){const s=e.toUpperCase(),a=n.find(l=>l.path.toUpperCase().includes(s));return a?he(n,a.path):null}for(const s of tn){const a=n.find(l=>l.path.toUpperCase().includes(s));if(a)return he(n,a.path)}return he(n,n[0].path)}function rn(t){return u(this,null,function*(){const{repo:e,file:r,quant:n,mmprojFile:s,mmprojQuant:a,hfToken:l}=t,o=yield nn(e,l),i=r??De(o,n,!1);if(!i)throw new Error(`No GGUF file found in repo "${e}"`);const c={url:`${be}/${e}/resolve/main/${i}`};if(s||a!==void 0){const h=s??De(o,a,!0);h&&(c.mmprojUrl=`${be}/${e}/resolve/main/${h}`)}if(l){const h=new URLSearchParams({token:l});c.url+=`?${h}`,c.mmprojUrl&&(c.mmprojUrl+=`?${h}`)}return c})}function sn(t,e){return u(this,null,function*(){if(!t.includes("/resolve/"))return;const r=t.replace("/resolve/","/raw/");try{const s=(yield fetch(r,{headers:e}).then(a=>a.text())).match(/^oid sha256:([0-9a-f]{64})$/m);return s?s[1]:void 0}catch{return}})}function fe(t){return{algorithm:"SHA-256",value:t}}var an=class{isSupported(){var t;return typeof navigator<"u"&&typeof((t=navigator.crossOriginStorage)==null?void 0:t.getFileHandle)=="function"}read(t){return u(this,null,function*(){try{return(yield navigator.crossOriginStorage.getFileHandle(fe(t))).getFile()}catch{return null}})}write(t,e){return u(this,null,function*(){const n=yield(yield navigator.crossOriginStorage.getFileHandle(fe(t),{create:!0,origins:"*"})).createWritable(),s=e.getReader();try{for(;;){const{done:a,value:l}=yield s.read();if(a)break;yield n.write(l)}}finally{yield n.close()}})}getSize(t){return u(this,null,function*(){try{return(yield(yield navigator.crossOriginStorage.getFileHandle(fe(t))).getFile()).size}catch{return-1}})}list(){return u(this,null,function*(){throw new Error("not implemented")})}delete(t){return u(this,null,function*(){throw new Error("not implemented")})}},ln=class{constructor(){m(this,"cos",new an),m(this,"priv",new Xt)}isSupported(){return this.priv.isSupported()}read(t,e){return u(this,null,function*(){if(e!=null&&e.sha256&&this.cos.isSupported()){const r=yield this.cos.read(e.sha256);if(r)return r}return this.priv.read(t)})}write(t,e,r,n=0){return u(this,null,function*(){if(r!=null&&r.sha256&&this.cos.isSupported()){if(n>0)throw new Error("COS backend cannot write at an offset");yield this.cos.write(r.sha256,e)}else yield this.priv.write(t,e,void 0,n)})}canWriteAt(t){return!(t!=null&&t.sha256&&this.cos.isSupported())}openWriter(t,e,r){if(!this.canWriteAt(r))throw new Error("COS backend cannot write at an offset");return this.priv.openWriter(t,e)}getSize(t,e){return u(this,null,function*(){if(e!=null&&e.sha256&&this.cos.isSupported()){const r=yield this.cos.getSize(e.sha256);if(r!==-1)return r}return this.priv.getSize(t)})}list(){return u(this,null,function*(){return this.priv.list()})}delete(t){return u(this,null,function*(){return this.priv.delete(t)})}},H="__metadata__",X="__partial__",on=5,cn=4,me={partsMinSize:64*1024*1024,partSize:32*1024*1024,savePrefixEvery:256*1024*1024},un="polyfill_for_older_version";function pe(t){if(t&&t.sha256)return{sha256:t.sha256}}var dn=class{constructor(t=[new ln]){m(this,"sb");for(const e of t)if(e.isSupported()){this.sb=e;return}throw new Error("No supported storage backend found")}getNameFromURL(t){return u(this,null,function*(){return ge(t,"")})}write(t,e,r){return u(this,null,function*(){yield this.sb.write(t,e),yield this.writeMetadata(t,r)})}download(t){return u(this,arguments,function*(e,r={}){var n,s,a,l,o,i,c,h,_,b,d,f,A,N,p,k;const R=yield ge(e,""),I=yield sn(e,(n=r.headers)!=null?n:{}),U=I?{sha256:I}:void 0,G=(l=(a=(s=this.sb).canWriteAt)==null?void 0:a.call(s,U))!=null?l:!1;let E=0,O="";const B=yield this.sb.getSize(R,U);if(B!==-1){const x=yield this.readMetadata(R);if((x==null?void 0:x.originalURL)===e&&x.originalSize===B){const q=M(M({},x),(o=r.metadataAdditional)!=null?o:{});JSON.stringify(q)!==JSON.stringify(x)&&(yield this.writeMetadata(R,q));return}const w=x?null:yield this.readMetadata(`${X}${R}`),Y=Math.min((i=w==null?void 0:w.contiguous)!=null?i:B,B);if(G&&(w==null?void 0:w.originalURL)===e&&je(w.etag)&&Y<w.originalSize)E=Y,O=w.etag;else{const q=yield fetch(e,M({method:"HEAD"},r.headers?{headers:r.headers}:{})),$=parseInt((c=q.headers.get("content-length"))!=null?c:"0",10),ee=We(q.headers.get("etag")),oe=(w==null?void 0:w.contiguous)===void 0||w.contiguous===$;if($>0&&$===B&&oe){yield this.writeMetadata(R,M({originalURL:e,originalSize:$,etag:ee,sha256:I},(h=r.metadataAdditional)!=null?h:{}));return}yield this.sb.delete(R),yield this.sb.delete(`${H}${R}`)}}const z=(_=r.retries)!=null?_:on,W=r.progressCallback;let F=0,v=0,C=0,j=E,L=E>0,T=E,S=G;const y=ze(r.headers);for(;;){let x=!1;try{const w=yield fetch(e,M({headers:M(M({},y),E>0||S?{Range:`bytes=${E}-`}:{})},r.signal?{signal:r.signal}:{}));if(w.status===416&&E>0){E=0,L=!1;continue}if(!w.ok||!w.body)throw new Oe(`Failed to fetch ${e}: HTTP ${w.status}`);const Y=(b=w.headers.get("etag"))!=null?b:"",q=_e(w);if(E>0){if(!(w.status===206&&Y===O&&(q==null?void 0:q.start)===E)&&(E=0,L=!1,w.status===206)){yield w.body.cancel();continue}}else if(w.status===206&&!q){if(yield w.body.cancel(),!S)throw new Error(`A partial response that cannot be checked: ${e}`);S=!1;continue}else if(w.status===206&&q&&q.start!==0)throw yield w.body.cancel(),new Error(`Wrong range from the server: ${e}`);O=Y,F=w.status===206?(d=q==null?void 0:q.total)!=null?d:0:parseInt((f=w.headers.get("content-length"))!=null?f:"0",10),L=G&&je(O)&&F>0,L&&E===0&&(yield this.sb.delete(R),yield this.writeMetadata(`${X}${R}`,{originalURL:e,originalSize:F,etag:O})),v=E;const $=(A=r.connections)!=null?A:cn;if(L&&w.status===206&&$>1&&F-E>=me.partsMinSize&&this.sb.openWriter){let K=0;if(yield this.downloadParts({url:e,fileKey:R,hint:U,response:w,offset:E,total:F,etag:O,connections:$,options:r,onBytes:V=>{v+=V;const Q=Date.now();W&&Q-K>100&&(K=Q,W({loaded:v,total:F}))},onPrefix:V=>T=V}),W==null||W({loaded:v,total:F}),v<F)throw new Error(`Incomplete download: ${v} of ${F} bytes`);break}let ee=0;const oe=new TransformStream({transform(K,V){if(v+=K.byteLength,W){const Q=Date.now();Q-ee>100&&(ee=Q,W({loaded:v,total:F}))}V.enqueue(K)},flush(){W==null||W({loaded:v,total:F||v})}});if(x=!0,yield this.sb.write(R,w.body.pipeThrough(oe),U,E),F>0&&v<F)throw new Error(`Incomplete download: ${v} of ${F} bytes`);break}catch(w){if(w instanceof Oe||((N=r.signal)==null?void 0:N.aborted)||(w==null?void 0:w.name)==="QuotaExceededError"||(w==null?void 0:w.name)==="NoModificationAllowedError")throw w;const q=L?yield this.sb.getSize(R,U):0,$=Math.min(q,x?v:T);if(T=$,$>j?(C=0,j=$):C++,z===0||C>z)throw w;E=Math.max($,0),C>0&&(yield Ot(1e3*gt(2,C-1)),(p=r.signal)==null||p.throwIfAborted())}}const P=M({originalURL:e,originalSize:F||v,etag:We(O)},(k=r.metadataAdditional)!=null?k:{});I&&(P.sha256=I),yield this.writeMetadata(R,P),yield this.sb.delete(`${H}${X}${R}`)})}downloadParts(t){return u(this,null,function*(){var e,r,n,s;const{url:a,fileKey:l,offset:o,total:i,etag:c}=t,h=me.partSize,_=Math.ceil((i-o)/h),b=v=>[o+v*h,Math.min(i,o+(v+1)*h)];let d=Promise.resolve();const f=v=>d=d.then(()=>this.writeMetadata(`${X}${l}`,{originalURL:a,originalSize:i,etag:c,contiguous:v}));yield f(o),t.onPrefix(o);const A=yield this.sb.openWriter(l,o,t.hint),N=new AbortController,p=()=>N.abort();(e=t.options.signal)==null||e.addEventListener("abort",p);const k=new Array(_).fill(!1);let R=0,I=o;const U=v=>u(this,null,function*(){for(k[v]=!0;R<_&&k[R];)R++;const C=Math.min(i,o+R*h);t.onPrefix(C),C-I>=me.savePrefixEvery&&(I=C,yield f(C))}),G=(v,C,j)=>u(this,null,function*(){const L=v.getReader(),T=()=>L.cancel().catch(()=>{});N.signal.addEventListener("abort",T);let S=C;try{for(;S<j;){const{done:y,value:P}=yield L.read();if(y&&N.signal.aborted)throw new DOMException("Aborted","AbortError");if(y)throw new Error(`Incomplete part: ${S} of ${j} bytes`);const x=Math.min(P.byteLength,j-S);yield A.write(S,P.subarray(0,x)),S+=x,t.onBytes(x)}}finally{N.signal.removeEventListener("abort",T),L.cancel().catch(()=>{})}});let E=1;const O=()=>u(this,null,function*(){for(var v,C,j,L;E<_;){const T=E++,[S,y]=b(T),P=yield fetch(a,{headers:D(M({},ze(t.options.headers)),{Range:`bytes=${S}-${y-1}`}),signal:N.signal});if(P.status!==206||!P.body||((v=P.headers.get("etag"))!=null?v:"")!==c||((C=_e(P))==null?void 0:C.start)!==S||((j=_e(P))==null?void 0:j.total)!==i)throw(L=P.body)==null||L.cancel().catch(()=>{}),new Error(`The file changed on the server or the range is not supported: ${a}`);yield G(P.body,S,y),yield U(T)}}),z=[u(this,null,function*(){yield G(t.response.body,...b(0)),yield U(0),yield O()}),...Array.from({length:t.connections-1},O)].map(v=>v.catch(C=>{throw N.abort(),C})),W=yield Promise.allSettled(z);(r=t.options.signal)==null||r.removeEventListener("abort",p),yield A.close();const F=W.flatMap(v=>v.status==="rejected"?[v.reason]:[]);if(F.length>0)throw(n=t.options.signal)!=null&&n.aborted?t.options.signal.reason:(s=F.find(v=>(v==null?void 0:v.name)!=="AbortError"))!=null?s:F[0]})}open(t){return u(this,null,function*(){const e=pe(yield this.getMetadata(t)),r=yield this.sb.read(t,e);if(r)return r;const n=yield ge(t,""),s=pe(yield this.getMetadata(n));return this.sb.read(n,s)})}getSize(t){return u(this,null,function*(){const e=pe(yield this.getMetadata(t));return this.sb.getSize(t,e)})}getMetadata(t){return u(this,null,function*(){const e=yield this.readMetadata(t);if(e)return e;const r=yield this.sb.getSize(t);return r>0?{etag:un,originalSize:r,originalURL:""}:null})}readMetadata(t){return u(this,null,function*(){const e=yield this.sb.read(`${H}${t}`);if(!e)return null;try{return yield new Response(e).json()}catch{return null}})}list(){return u(this,null,function*(){const t=yield this.sb.list(),e={};for(const{key:n}of t)if(n.startsWith(H)){const s=yield this.sb.read(n);if(s){const a=yield new Response(s).json().catch(()=>null);e[n.slice(H.length)]=a}}const r=[];for(const{key:n,size:s}of t)n.startsWith(H)||r.push({name:n,size:s,metadata:e[n]||{originalSize:s,originalURL:"",etag:""}});return r})}clear(){return u(this,null,function*(){yield this.deleteMany(()=>!0)})}delete(t){return u(this,null,function*(){const e=yield this.getNameFromURL(t);yield this.deleteMany(r=>r.name===t||r.name===e)})}deleteMany(t){return u(this,null,function*(){const e=yield this.list();for(const r of e)t(r)&&(yield this.sb.delete(r.name),yield this.sb.delete(`${H}${r.name}`),yield this.sb.delete(`${H}${X}${r.name}`))})}writeMetadata(t,e){return u(this,null,function*(){const r=new Blob([JSON.stringify(e)],{type:"text/plain"});yield this.sb.write(`${H}${t}`,r.stream())})}},ut=dn,Oe=class extends Error{};function ze(t){return Object.fromEntries(Object.entries(t??{}).filter(([e])=>e.toLowerCase()!=="range"))}function We(t){return(t||"").replace(/[^A-Za-z0-9]/g,"")}function je(t){return!!t&&!t.startsWith("W/")}function _e(t){var e;const r=/^bytes (\d+)-\d+\/(\d+|\*)$/.exec((e=t.headers.get("content-range"))!=null?e:"");return r?{start:parseInt(r[1],10),total:r[2]==="*"?0:parseInt(r[2],10)}:null}function ge(t,e){return u(this,null,function*(){const r=yield crypto.subtle.digest("SHA-1",new TextEncoder().encode(t)),s=Array.from(new Uint8Array(r)).map(a=>a.toString(16).padStart(2,"0")).join("");return`${e}${s}_${t.split("/").pop()}`})}var hn=3,ve=class{constructor(t,e,r,n,s={}){m(this,"modelManager"),m(this,"url"),m(this,"mmprojUrl"),m(this,"draftUrl"),m(this,"loraUrls"),m(this,"size"),m(this,"files");var a;this.modelManager=t,this.url=e,this.mmprojUrl=r,this.draftUrl=s.draftUrl,this.loraUrls=(a=s.loraUrls)!=null?a:[],n?(this.files=this.getAllFiles(n),this.size=ie(this.files.map(l=>l.metadata.originalSize))):(this.files=[],this.size=0)}open(){return u(this,null,function*(){if(this.size===-1)throw new g("Model is deleted from the cache; Call ModelManager.downloadModel to re-download the model","load_error");const t=[];for(const e of this.files){const r=yield this.modelManager.cacheManager.open(e.name);if(!r)throw new Error(`Failed to open file ${e.name}; Hint: the model may be invalid, please refresh it`);t.push(r)}return t})}validate(){const t=this.getAllUrls().length;if(this.size===-1)return"deleted";if(this.size<16||this.files.length!==t)return"invalid";for(const e of this.files)if(!e.metadata||e.metadata.originalSize!==e.size)return"invalid";return"valid"}refresh(){return u(this,arguments,function*(t={}){var e;const r=this.getAllUrls(),n=r.map((c,h)=>({url:c,index:h}));this.modelManager.logger.debug("Downloading model files:",r);const s=(e=this.modelManager.params.parallelDownloads)!=null?e:hn,a=yield this.getTotalDownloadSize(r),l=[],o=()=>u(this,null,function*(){for(;n.length>0;){const c=n.shift();if(!c)break;yield this.modelManager.cacheManager.download(c.url,D(M({},t),{metadataAdditional:{originalURL:c.url,mmprojURL:this.mmprojUrl,draftURL:this.draftUrl,loraURLs:this.loraUrls.length?this.loraUrls:void 0},progressCallback:({loaded:h})=>{var _;l[c.index]=h,(_=t.progressCallback)==null||_.call(t,{loaded:ie(l),total:a})}}))}}),i=[];for(let c=0;c<s;c++)i.push(o()),l.push(0);if(yield Promise.all(i),this.files=this.getAllFiles(yield this.modelManager.cacheManager.list()),this.files.length!==r.length)throw new Error(`Model file not found after download: ${this.url}`);this.size=this.files.reduce((c,h)=>c+h.metadata.originalSize,0)})}remove(){return u(this,null,function*(){this.files=this.getAllFiles(yield this.modelManager.cacheManager.list()),yield this.modelManager.cacheManager.deleteMany(t=>!!this.files.find(e=>e.name===t.name)),this.size=-1})}getAllUrls(){const t=[...dt.parseModelUrl(this.url)];return this.mmprojUrl&&t.push(this.mmprojUrl),this.draftUrl&&t.push(this.draftUrl),t.push(...this.loraUrls),[...new Set(t)]}getAllFiles(t){const e=[];for(const r of this.getAllUrls()){const n=t.find(s=>s.metadata.originalURL===r);n&&e.push(n)}return e}getTotalDownloadSize(t){return u(this,null,function*(){const r=(yield Promise.all(t.map(n=>fetch(n,{method:"HEAD"})))).map(n=>Number(n.headers.get("content-length")||"0"));return ie(r)})}},dt=class ht{constructor(e={}){m(this,"cacheManager"),m(this,"params"),m(this,"logger"),this.cacheManager=e.cacheManager||new ut,this.params=e,this.logger=e.logger||console}static parseModelUrl(e){var r;if(Array.isArray(e))return e;const n=/-(\d{5})-of-(\d{5})\.gguf(?:\?.*)?$/,s=e.match(/\.gguf(\?.*)?$/),a=(r=s==null?void 0:s[1])!=null?r:"",l=e.match(n);if(!l)return[e];const o=e.replace(n,""),i=l[2];return Array.from({length:Number(i)},(h,_)=>(_+1).toString().padStart(5,"0")).map(h=>`${o}-${h}-of-${i}.gguf${a}`)}getModels(){return u(this,arguments,function*(e={}){var r;const n=yield this.cacheManager.list();let s=[];for(const a of n){if(!a.metadata.originalURL)continue;const l=ht.parseModelUrl(a.metadata.originalURL),o=a.metadata.mmprojURL,i=l.length===1||l[0]===a.metadata.originalURL,c=a.metadata.originalURL===a.metadata.draftURL||!!((r=a.metadata.loraURLs)!=null&&r.includes(a.metadata.originalURL));i&&!c&&s.push(new ve(this,a.metadata.originalURL,o,n,{draftUrl:a.metadata.draftURL,loraUrls:a.metadata.loraURLs}))}return e.includeInvalid||(s=s.filter(a=>a.validate()==="valid")),s})}downloadModel(e){return u(this,arguments,function*(r,n={}){const s=le(r)?{url:r}:r;if(!Gt(s.url))throw new g(`Invalid model URL: ${s.url}; URL must ends with ".gguf"`,"download_error");const a=new ve(this,s.url,s.mmprojUrl,void 0,{draftUrl:s.draftUrl,loraUrls:s.loraUrls});return a.validate()!=="valid"&&(yield a.refresh(n)),a})}getModelOrDownload(e){return u(this,arguments,function*(r,n={}){var s;const a=yield this.getModels(),l=(i,c)=>i.length===c.length&&i.every((h,_)=>h===c[_]),o=a.find(i=>{var c;return i.url===r.url&&i.mmprojUrl===r.mmprojUrl&&i.draftUrl===r.draftUrl&&l(i.loraUrls,(c=r.loraUrls)!=null?c:[])});return o?((s=n.progressCallback)==null||s.call(n,{loaded:o.size,total:o.size}),o):this.downloadModel(r,n)})}clear(){return u(this,null,function*(){yield this.cacheManager.clear()})}},$e={wasm:"https://cdn.jsdelivr.net/npm/@wllama/wllama-compat@4.0.0/wasm/wllama.wasm"};D(M({},console),{debug:()=>{}});var g=class extends Error{constructor(t,e="unknown_error"){super(t),m(this,"type"),this.type=e}},ne=class extends Error{constructor(){super("Operation aborted"),m(this,"name","AbortError")}},Be=class extends Error{constructor(t,e){super(t),m(this,"name","RuntimeError"),m(this,"stack"),this.stack=e}},fn=t=>{const e=new Int16Array(t.length);for(let s=0;s<t.length;s++)e[s]=Math.max(-1,Math.min(1,t[s]))*32767;const r=new Uint8Array(e.buffer);let n="";for(let s=0;s<r.length;s+=32768)n+=String.fromCharCode(...r.subarray(s,s+32768));return btoa(n)},mn=8,pn=20,_n=class{constructor(t,e){this.proxy=t,this.reqId=e,m(this,"closed",!1),m(this,"pending",[]),m(this,"wakeUp",()=>{}),m(this,"sent",!1)}send(t){return u(this,null,function*(){if(!(yield this.proxy.wllamaAction("realtime_send",{_name:"rtsd_req",req_id:this.reqId,data_json:JSON.stringify(t)})).success)throw new g("Realtime session is closed","inference_error");this.sent=!0,this.wakeUp()})}appendAudio(t){return u(this,null,function*(){yield this.send({type:"input_audio_buffer.append",audio:fn(t)})})}events(){return Me(this,null,function*(){let t=0;for(;this.pending.length>0||!this.closed;){if(this.pending.length>0){yield this.pending.shift();continue}const e=yield new J(this.proxy.wllamaAction("get_result",{_name:"gres_req",req_id:this.reqId}));e.has_more||(this.closed=!0),this.sent&&(this.sent=!1,t=0),e.data_json?(t=0,this.pending.push(...JSON.parse(e.data_json))):++t>mn&&(yield new J(new Promise(r=>{const n=setTimeout(r,pn);this.wakeUp=()=>{clearTimeout(n),r()}})))}})}close(){return u(this,null,function*(){this.closed||(this.closed=!0,this.pending=[],this.wakeUp(),yield this.proxy.wllamaAction("cancel",{_name:"cncl_req",req_id:this.reqId}))})}},ft=class ke{constructor(e,r={}){m(this,"cacheManager"),m(this,"modelManager"),m(this,"compat",null),m(this,"proxy",null),m(this,"rpcWorkers",[]),m(this,"exitCount",0),m(this,"config"),m(this,"pathConfig"),m(this,"useMultiThread",!1),m(this,"nbThreads",1),m(this,"useEmbeddings",!1),m(this,"useRerank",!1),m(this,"loadedContextInfo",null),m(this,"seed"),m(this,"bosToken",-1),m(this,"eosToken",-1),m(this,"eotToken",-1),m(this,"eogTokens",new Set),m(this,"addBosToken",!1),m(this,"addEosToken",!1),m(this,"mediaMarker"),m(this,"chatTemplate"),m(this,"metadata"),m(this,"hasEncoder",!1),m(this,"decoderStartToken",-1),m(this,"chatTemplateKwargs",{});var n,s,a;if($t(),!e)throw new g("AssetsPathConfig is required");this.pathConfig=e,this.config=r,this.cacheManager=(n=r.cacheManager)!=null?n:new ut,this.modelManager=(a=r.modelManager)!=null?a:new dt({cacheManager:this.cacheManager,logger:(s=r.logger)!=null?s:console,parallelDownloads:r.parallelDownloads,allowOffline:r.allowOffline}),this.setCompat("default")}logger(){var e;return(e=this.config.logger)!=null?e:console}checkModelLoaded(){if(!this.isModelLoaded())throw new g("loadModel() is not yet called","model_not_loaded")}static getLibllamaVersion(){return ue}setCompat(e,r){this.compat=e==="default"?$e:e}isModelLoaded(){return!!this.proxy&&!!this.metadata}getBOS(){return this.bosToken}getEOS(){return this.eosToken}getEOT(){return this.eotToken}isTokenEOG(e){return e===this.eosToken||e===this.eotToken||this.eogTokens.has(e)}getDecoderStartToken(){return this.decoderStartToken}getModelMetadata(){return this.checkModelLoaded(),this.metadata}isMultithread(){return this.checkModelLoaded(),this.useMultiThread}getNumThreads(){return this.checkModelLoaded(),this.useMultiThread?this.nbThreads:1}isEncoderDecoderArchitecture(){return this.checkModelLoaded(),this.hasEncoder}mustAddBosToken(){return this.checkModelLoaded(),this.addBosToken}mustAddEosToken(){return this.checkModelLoaded(),this.addEosToken}getChatTemplate(){var e;return this.checkModelLoaded(),(e=this.chatTemplate)!=null?e:null}isSupportWebGPU(){return Fe()}loadModelFromUrl(e){return u(this,arguments,function*(r,n={}){var s;const a=le(r)?{url:r}:r,o=((s=n.useCache)!=null?s:!0)?yield this.modelManager.getModelOrDownload(a,n):yield this.modelManager.downloadModel(a,n);return yield this.loadModel(o,n)})}loadModelFromHF(e){return u(this,arguments,function*(r,n={}){const s=yield rn(r);return yield this.loadModelFromUrl(s,n)})}loadModel(e){return u(this,arguments,function*(r,n={}){var s,a,l,o,i,c,h,_,b,d,f,A,N;let p;if(r instanceof ve){const y=r;p=yield y.open();const P=y.draftUrl?y.files.findIndex(x=>x.metadata.originalURL===y.draftUrl):-1;if(P>=0){const[x]=p.splice(P,1);n=D(M({},n),{spec_draft_model:(s=n.spec_draft_model)!=null?s:x})}}else p=[...r];if(p.some(y=>y.size===0))throw new g("Input model (or splits) must be non-empty Blob or File","load_error");if(!this.pathConfig.default)throw new g('"default" is missing from pathConfig',"load_error");if(this.proxy)throw new g("Module is already initialized","load_error");const k=yield Pe(),R=Math.floor((navigator.hardwareConcurrency||1)/2),I=(a=n.n_threads)!=null?a:R;this.nbThreads=I,this.useMultiThread=k&&I>1;const U=((l=n.lora_adapters)!=null?l:[]).map(y=>M({},y)),G=U.flatMap(y=>y.blob?[y.blob]:[]);let E;try{E=yield zt(p,n.spec_draft_model instanceof Blob?n.spec_draft_model:void 0,G)}catch(y){throw new g(y.message,"load_error")}let O=0;const B=[...U.map(y=>{var P;const x=y.blob?`/models/${E.loras[O++].name}`:y.path;if(!x)throw new g("A LoRA adapter needs a path or a blob","load_error");return{path:x,scale:(P=y.scale)!=null?P:1}}),...E.loras.slice(G.length).map(y=>({path:`/models/${y.name}`,scale:1}))],z=this.getWorkerResources();n.n_gpu_layers===0?z.noWebGPU=!0:ce()&&Fe()&&(z.compat||ae())&&this.logger().warn("WebGPU on Firefox is slower than on other browsers, due to a Firefox bug (https://bugzilla.mozilla.org/show_bug.cgi?id=1870699). wllama works around most of it, see https://github.com/ngxson/wllama/issues/296");const W=this.pickRpcWorkers(n,z),F=n.rpc_workers===void 0?this.autoRpcMemMax(E.llm,z):void 0;this.proxy=new de(z,this.useMultiThread?I:0,(o=this.config.suppressNativeLog)!=null?o:!1,this.logger());let v=(i=n.log_level)!=null?i:2;this.config.suppressNativeLog&&(v=9999);const C=this.proxy,j=[],L=()=>u(this,null,function*(){if(this.proxy===C)yield this.exit();else{yield C.wllamaExit();for(const y of j)yield y.wllamaExit()}});let T;try{const y=yield this.startRpcWorkers(W,z,j);yield C.moduleInit(E.all,y),this.logger().debug("Calling wllamaStart...");const P=yield C.wllamaStart();if(!P.success)throw new g(`Error while calling start function, result = ${P}`);if(yield this.checkWasmVersion(P.version),this.logger().debug("Loading model..."),T=yield C.wllamaAction("load",{_name:"load_req",log_level:v,use_mmap:!re(z.compat),use_mlock:!1,n_gpu_layers:(c=n.n_gpu_layers)!=null?c:99999,token_embd_on_gpu:(h=n.token_embd_on_gpu)!=null?h:!0,rpc_mem_max:F,n_ctx:(_=n.n_ctx)!=null?_:1024,n_threads:this.useMultiThread?I:1,n_ctx_auto:!1,mmproj_path:E.mmproj?`/models/${rt}`:void 0,model_paths:E.llm.map(x=>`models/${x.name}`),embeddings:n.embeddings,offload_kqv:n.offload_kqv,n_batch:n.n_batch,n_ubatch:n.n_ubatch,pooling_type:n.pooling_type,rope_scaling_type:n.rope_scaling_type,rope_freq_base:n.rope_freq_base,rope_freq_scale:n.rope_freq_scale,yarn_ext_factor:n.yarn_ext_factor,yarn_attn_factor:n.yarn_attn_factor,yarn_beta_fast:n.yarn_beta_fast,yarn_beta_slow:n.yarn_beta_slow,yarn_orig_ctx:n.yarn_orig_ctx,cache_type_k:n.cache_type_k,cache_type_v:n.cache_type_v,n_parallel:(b=n.n_parallel)!=null?b:4,kv_unified:(d=n.kv_unified)!=null?d:!0,flash_attn:n.flash_attn,swa_full:n.swa_full,chat_template:n.chat_template,jinja:n.jinja,reasoning:n.reasoning,image_min_tokens:n.image_min_tokens,image_max_tokens:n.image_max_tokens,warmup:n.warmup,no_kv_offload:n.no_kv_offload,mmproj_offload:n.mmproj_offload,cont_batching:n.cont_batching,n_keep:n.n_keep,ctx_shift:n.ctx_shift,cache_idle_slots:n.cache_idle_slots,n_cache_reuse:n.n_cache_reuse,lora_paths:B.length?B.map(x=>x.path):void 0,lora_scales:B.length?B.map(x=>{var w;return(w=x.scale)!=null?w:1}):void 0,lora_init_without_apply:n.lora_init_without_apply,spec_draft_model:E.draft?`/models/${st}`:n.spec_draft_model,spec_draft_ngl:n.spec_draft_ngl,spec_draft_n_max:n.spec_draft_n_max,spec_draft_n_min:n.spec_draft_n_min,spec_draft_p_min:n.spec_draft_p_min,spec_draft_threads:n.spec_draft_threads,spec_draft_threads_batch:n.spec_draft_threads_batch,spec_type:(A=n.spec_type)!=null?A:(f=E.draft)==null?void 0:f.spec_type,spec_ngram_simple_size_n:n.spec_ngram_simple_size_n,spec_ngram_simple_size_m:n.spec_ngram_simple_size_m,spec_ngram_simple_min_hits:n.spec_ngram_simple_min_hits,spec_ngram_mod_n_min:n.spec_ngram_mod_n_min,spec_ngram_mod_n_max:n.spec_ngram_mod_n_max,spec_ngram_mod_n_match:n.spec_ngram_mod_n_match,kv_overrides_keys:n.kv_overrides?Object.keys(n.kv_overrides):void 0,kv_overrides_vals:n.kv_overrides?Object.values(n.kv_overrides):void 0,reasoning_budget_tokens:n.reasoning_budget_tokens,reasoning_budget_message:n.reasoning_budget_message,reasoning_format:n.reasoning_format,skip_chat_parsing:n.skip_chat_parsing,prefill_assistant:n.prefill_assistant}),!T.success&&!T.n_rpc_workers)throw new g("Failed to load model","load_error")}catch(y){throw yield L(),y}if(!T.success){this.logger().debug(`The model does not fit in one wasm instance, using ${T.n_rpc_workers} rpc workers`);const y=this.exitCount;if(yield L(),this.exitCount!==y+1)throw new g("exit() was called while the model was loading","load_error");return yield this.loadModel(p,D(M({},n),{rpc_workers:T.n_rpc_workers}))}const S=D(M({},T),{metadata:{}});for(let y=0;y<T.metadata_key.length;y++)S.metadata[T.metadata_key[y]]=T.metadata_val[y];this.seed=n.seed,this.bosToken=S.token_bos,this.eosToken=S.token_eos,this.eotToken=S.token_eot,this.useEmbeddings=!!n.embeddings,this.useRerank=n.pooling_type=="rank",this.metadata={hparams:{nVocab:S.n_vocab,nCtxTrain:S.n_ctx_train,nEmbd:S.n_embd,nLayer:S.n_layer},meta:S.metadata},this.hasEncoder=!!S.has_encoder,this.decoderStartToken=S.token_decoder_start,this.addBosToken=S.add_bos_token,this.addEosToken=S.add_eos_token,this.chatTemplate=S.metadata["tokenizer.chat_template"],this.loadedContextInfo=S,this.eogTokens=new Set(S.list_tokens_eog),this.mediaMarker=S.media_marker,this.chatTemplateKwargs=(N=n.default_template_kwargs)!=null?N:{},this.logger().debug({loadedCtxInfo:S})})}getLoadedContextInfo(){if(this.checkModelLoaded(),!this.loadedContextInfo)throw new g("Loaded context info is not available");return M({},this.loadedContextInfo)}createEmbedding(e){return u(this,null,function*(){if(this.checkModelLoaded(),!this.useEmbeddings)throw new g("Embeddings is not enabled. Please set it via LoadModelParams.embeddings");if(e.embd_normalize!==void 0&&(!Number.isInteger(e.embd_normalize)||e.embd_normalize<-1))throw new g("embd_normalize must be an integer >= -1","inference_error");const{input:r,files:n}=this.prepareEmbeddingInput(e.input),s=yield this.proxy.wllamaAction("embedding",{_name:"embd_req",data_json:JSON.stringify(D(M({},e),{input:r})),files:n.map(a=>new Uint8Array(a))});if(!s.success)throw new g(s.message||"Model failed to start inference","inference_error");return yield this.getResponse(e,!1,s.req_id)})}createRerank(e){return u(this,null,function*(){var r,n;if(this.checkModelLoaded(),!this.useEmbeddings||!this.useRerank)throw new g("Rerank is not enabled. Please set it via LoadModelParams: embeddings = true and pooling_type = rank");const s=(r=e.top_n)!=null?r:e.documents.length;let a=0;const l=[];for(let o=0;o<e.documents.length;o++){const i=yield this.proxy.wllamaAction("rerank",{_name:"rrnk_req",data_json:JSON.stringify({query:e.query,document:e.documents[o]})});if(!i.success)throw new g("Model failed to start reranking","inference_error");const{score:c,tokens_evaluated:h}=yield this.getSingleResult(i.req_id,"reranking");a+=h,l.push({index:o,score:c})}return l.sort((o,i)=>i.score-o.score),{model:(n=this.getModelMetadata().meta["general.name"])!=null?n:"",object:"list",usage:{prompt_tokens:a,total_tokens:a},results:l.slice(0,s).map(({index:o,score:i})=>({index:o,relevance_score:i}))}})}createSystemOne(e){return u(this,null,function*(){this.checkModelLoaded();const r=yield this.proxy.wllamaAction("systemone",{_name:"sys1_req",data_json:JSON.stringify(e)});if(!r.success)throw new g("Model failed to start systemone","inference_error");return yield this.getSingleResult(r.req_id,"systemone")})}createSpeech(e){return u(this,null,function*(){this.checkModelLoaded();const r=this.getSpeechChunks(e,this.proxy);if(e.stream)return r;try{for(var n=Je(r),s,a,l;s=!(a=yield n.next()).done;s=!1){const o=a.value;if(o.final)return{audio:o.audio,sample_rate:o.sample_rate}}}catch(o){l=[o]}finally{try{s&&(a=n.return)&&(yield a.call(n))}finally{if(l)throw l[0]}}throw new g("No speech result received","inference_error")})}createTranscription(e){return u(this,null,function*(){if(this.checkModelLoaded(),!this.supportInputModality("audio"))throw new g("Audio input is not supported by the loaded model","inference_error");if(e.stream&&e.onData)yield this.createCompletionImpl(e);else return e.stream?yield this.createCompletionGenerator(e):yield this.createCompletionImpl(D(M({},e),{stream:!1}))})}createRealtimeSession(){return u(this,arguments,function*(e={}){this.checkModelLoaded();const r=this.seed!==void 0?{seed:this.seed}:{},n=yield this.proxy.wllamaAction("realtime_start",{_name:"rtst_req",data_json:JSON.stringify(M(M({},r),e))});if(!n.success)throw new g(n.message||"Model failed to start realtime session","inference_error");return new _n(this.proxy,n.req_id)})}createChatCompletion(e){return u(this,null,function*(){var r;if(Object.keys(this.chatTemplateKwargs).length>0&&(e=D(M({},e),{chat_template_kwargs:M(M({},this.chatTemplateKwargs),(r=e.chat_template_kwargs)!=null?r:{})})),e.stream&&e.onData)yield this.createCompletionImpl(e);else return e.stream?yield this.createCompletionGenerator(e):yield this.createCompletionImpl(D(M({},e),{stream:!1}))})}createCompletion(e){return u(this,null,function*(){if(e.stream&&e.onData)yield this.createCompletionImpl(e);else return e.stream?yield this.createCompletionGenerator(e):yield this.createCompletionImpl(D(M({},e),{stream:!1}))})}createCompletionImpl(e){return u(this,null,function*(){this.checkModelLoaded();const r=!!e.stream,n=!!e.messages,s=!!e.file,a={};this.seed!==void 0&&(a.seed=this.seed);let l=[];if(s){const i=e,{file:c}=i,h=Se(i,["file"]);l=[c];const _={};for(const b of["stream","max_tokens","temperature"])h[b]!==void 0&&(_[b]=String(h[b]));e=M(M({},h),_)}if(n){const i=this.prepareMultimodalInput(e);e=i.params,l=i.files}const o=yield this.proxy.wllamaAction("completion",{_name:"cmpl_req",is_chat:n,is_asr:s,data_json:JSON.stringify(M(M({},e),a)),files:l.map(i=>new Uint8Array(i))});if(!o.success)throw new g("Model failed to start inference","inference_error");return yield this.getResponse(e,r,o.req_id)})}createCompletionGenerator(e){return new Promise(r=>{const n=Ht(s=>{this.createCompletionImpl(D(M({},e),{onData:a=>s(a)})).then(()=>s(void 0,!0)).catch(a=>s(void 0,!1,a))});r(n())})}supportInputModality(e){if(this.checkModelLoaded(),e==="image")return!!this.loadedContextInfo.has_image_input;if(e==="audio")return!!this.loadedContextInfo.has_audio_input;if(e==="video")return!!this.loadedContextInfo.has_video_input;throw new g("Unsupported modality: "+e,"unknown_error")}saveSlotState(e=0){return u(this,null,function*(){this.checkModelLoaded();const r=yield this.proxy.wllamaAction("slot_save",{_name:"slsv_req",id_slot:e});if(!r.success)throw new g(r.message||"Failed to save slot state","inference_error");return r.data})}restoreSlotState(e,r=0){return u(this,null,function*(){this.checkModelLoaded();const n=yield this.proxy.wllamaAction("slot_restore",{_name:"slrs_req",id_slot:r,data:e});if(!n.success)throw new g(n.message||"Failed to restore slot state","inference_error");return n.n_tokens})}tokenize(e){return u(this,arguments,function*(r,n={}){var s,a,l;this.checkModelLoaded();const o=yield this.proxy.wllamaAction("tokenize",{_name:"tokn_req",data_json:JSON.stringify({content:r,add_special:(s=n.addSpecial)!=null?s:!1,parse_special:(a=n.parseSpecial)!=null?a:!0,with_pieces:(l=n.withPieces)!=null?l:!1})});return JSON.parse(o.data_json).tokens})}detokenize(e){return u(this,null,function*(){this.checkModelLoaded();const r=yield this.proxy.wllamaAction("detokenize",{_name:"dtkn_req",data_json:JSON.stringify({tokens:e})});return JSON.parse(r.data_json).content})}exit(){return u(this,null,function*(){this.exitCount++;const e=this.proxy,r=this.rpcWorkers;this.proxy=null,this.rpcWorkers=[],yield e==null?void 0:e.wllamaExit();for(const n of r)yield n.wllamaExit()})}pickRpcWorkers(e,r){if(e.rpc_workers!==void 0){const n=e.rpc_workers;if(!Number.isInteger(n)||n<0||n>Te)throw new g(`rpc_workers must be an integer from 0 to ${Te}`,"load_error");if(e.rpc_workers>0&&!this.useMultiThread)throw new g("rpc_workers needs multi-thread, see the Cross-Origin headers in README","load_error");if(e.rpc_workers>0&&!re(r.compat))throw new g(ke.RPC_NEEDS_ASYNC_READ,"load_error");return e.rpc_workers}return 0}autoRpcMemMax(e,r){const n=e.reduce((s,a)=>s+a.blob.size,0);if(!(n<Ie.autoMinSize)){if(!re(r.compat)){if(n>=Ye.maxFileSize)throw new g(ke.RPC_NEEDS_ASYNC_READ,"load_error");return}return this.useMultiThread?Ie.mainMemMax:void 0}}startRpcWorkers(e,r,n){return u(this,null,function*(){var s;if(e<=0)return;const a=16*1024*1024,l=64,o=this.useMultiThread?this.nbThreads:0,i=[];for(let h=0;h<e;h++){const _=5001+h,b=new SharedArrayBuffer(l+2*a),d=new de(D(M({},r),{noWebGPU:!0}),o,(s=this.config.suppressNativeLog)!=null?s:!1,this.logger());this.rpcWorkers.push(d),n.push(d),yield d.moduleInit([],{env:{},channels:[{port:_,sab:b,role:"server"}]}),yield d.rpcServe(_,Math.max(o,1)),i.push({port:_,sab:b,role:"client"})}return{env:{WLLAMA_RPC_SERVERS:i.map(h=>`127.0.0.1:${h.port}`).join(",")},channels:i}})}testBackendOps(){return u(this,arguments,function*(e=[]){var r;if(!this.pathConfig.default)throw new g('"default" is missing from pathConfig',"load_error");if(!(yield Pe()))throw new g("Multi-threading is required to run backend ops tests, but it is not supported in the current environment.");const n=new de(this.getWorkerResources(),0,(r=this.config.suppressNativeLog)!=null?r:!1,this.logger());try{yield n.moduleInit([]);const s=yield n.wllamaStart();if(!s.success)throw new g(`Error while calling start function, result = ${s}`);const a=yield n.wllamaAction("test_backend_ops",{_name:"tbop_req",args:["test-backend-ops",...e]});return{retcode:a.retcode,success:a.success}}finally{yield n.wllamaExit()}})}_getDebugInfo(){return u(this,null,function*(){return this.checkModelLoaded(),yield this.proxy.wllamaDebug()})}jsonDecode(e){try{return JSON.parse(e)}catch{throw this.logger().error("Failed to parse JSON:",e),new g("Failed to parse model output","inference_error")}}replaceMedia(e,r){return e.map(n=>{if(n.type==="text")return n;if(!this.mediaMarker)throw new g("Media marker is undefined","inference_error");return r.push(n.data),{type:"text",text:this.mediaMarker}})}prepareMultimodalInput(e){const r=e.messages,n=[],s=[];for(const a of r)Array.isArray(a.content)?n.push(D(M({},a),{content:this.replaceMedia(a.content,s)})):n.push(a);return{params:D(M({},e),{messages:n}),files:s}}prepareEmbeddingInput(e){const r=[],n=o=>typeof o=="object"&&o!==null&&"type"in o&&(o.type==="text"||o.type==="image"),s=o=>Array.isArray(o)&&o.length>0&&o.every(n),a=o=>{if(o.some(c=>c.type==="text"&&typeof c.text!="string"))throw new g('Text input must contain a string in "text"',"inference_error");const i=this.replaceMedia(o,r).map(c=>c.text).join("");if(i.length===0)throw new g("Input content cannot be empty","inference_error");return i};let l=e;if(s(e)?l=a(e):Array.isArray(e)&&e.length>0&&e.every(s)&&(l=e.map(a)),r.length>0&&!this.supportInputModality("image"))throw new g("Image input is not supported by the loaded model","inference_error");return{input:l,files:r}}cancelRequest(e){return u(this,null,function*(){try{yield this.proxy.wllamaAction("cancel",{_name:"cncl_req",req_id:e})}catch(r){this.logger().warn("Failed to cancel request",e,r)}})}getSpeechChunks(e,r){return Me(this,null,function*(){const n=e,{speaker_ref:s,abortSignal:a}=n,l=Se(n,["speaker_ref","abortSignal"]);if(a!=null&&a.aborted)throw new ne;if(this.proxy!==r)throw new g("The model of this speech stream is not loaded anymore","inference_error");const o=this.seed!==void 0?{seed:this.seed}:{},i=yield new J(r.wllamaAction("tts",{_name:"tts__req",data_json:JSON.stringify(M(M({},o),l)),files:s?[new Uint8Array(s)]:[]}));if(!i.success)throw new g(i.message||"Model failed to start speech generation","inference_error");const c=i.req_id,h=()=>u(this,null,function*(){this.proxy===r&&(yield this.cancelRequest(c))}),_=()=>void h();a==null||a.addEventListener("abort",_,{once:!0});let b=!1;try{for(;;){if(a!=null&&a.aborted)throw new ne;const d=yield new J(r.wllamaAction("get_result",{_name:"gres_req",req_id:c}));if(a!=null&&a.aborted)throw new ne;if(b=!d.has_more,d.data_json){const f=this.jsonDecode(d.data_json);if(d.is_error)throw new g(f.message||"Unknown speech error","inference_error");yield{audio:d.data_raw.slice().buffer,sample_rate:f.sample_rate,final:f.final}}if(b)return}}finally{a==null||a.removeEventListener("abort",_),b||(yield new J(h()))}})}getSingleResult(e,r){return u(this,null,function*(){let n=!1;try{for(;;){const s=yield this.proxy.wllamaAction("get_result",{_name:"gres_req",req_id:e}),a=s.data_json;if(a&&a.length>0){if(s.is_error){const l=this.jsonDecode(a);throw new g(l.message||`Unknown ${r} error`,"inference_error")}return n=!0,this.jsonDecode(a)}if(!s.has_more){n=!0;break}}throw new g(`No ${r} result received`,"inference_error")}finally{n||(yield this.cancelRequest(e))}})}getResponse(e,r,n){return u(this,null,function*(){var s,a;let l=null,o=!1;try{for(;;){if((s=e.abortSignal)!=null&&s.aborted)throw new ne;const i=yield this.proxy.wllamaAction("get_result",{_name:"gres_req",req_id:n}),c=i.data_json;if(!c||c.length===0){if(i.has_more)continue;o=!0;break}if(c=="null")continue;let h=this.jsonDecode(c);if(l=h,i.is_error)throw this.logger().error("Model returned an error:",h),new g(h.message||"Unknown inference error","inference_error");if(r){Array.isArray(h)||(h=[h]);for(const _ of h)(a=e.onData)==null||a.call(e,_),l=_}if(!i.has_more){o=!0;break}}}finally{o||(yield this.cancelRequest(n))}return l})}checkWasmVersion(e){return u(this,null,function*(){const r=s=>s==null?void 0:s.split("-").pop();if(r(e)===r(ue))return;const n=`wasm file version (${e??"unknown"}) does not match the expected version (${ue})`;if(this.config.skipVersionCheck){this.logger().warn(n);return}throw yield this.exit(),new g(`${n}. Use the wasm file from the same release, or set skipVersionCheck to ignore this error`,"version_mismatch")})}getWorkerResources(){const e={wasmPath:Re(this.pathConfig.default),compat:!1};return(ce()?!at():Jt())&&(this.compat?(this.compat.wasm===$e.wasm&&(this.logger().warn("Compatibility mode is activated, using resources from CDN. To use local resources, please refer to @wllama/wllama-compat package."),this.logger().warn("IMPORTANT: Performance will be significantly degraded in compatibility mode.")),e.wasmPath=Re(this.compat.wasm),e.jsPath=this.compat.worker,e.compat=!0):this.logger().warn("Not using compat mode, the browser does not support JSPI or wasm relaxed SIMD: WebGPU and models over 4GB are disabled")),ce()&&!ae()&&this.logger().warn('This version of Firefox does not support JSPI, WebGPU and models over 4GB are disabled. Consider updating it, or enabling "javascript.options.wasm_js_promise_integration" in "about:config".'),e}};m(ft,"RPC_NEEDS_ASYNC_READ","The model does not fit in one wasm instance (4GB): rpc workers need a browser with JSPI, or the compat build (see setCompat)");var gn=ft;export{dn as CacheManager,me as DOWNLOAD_CONFIG,ve as Model,dt as ModelManager,un as POLYFILL_ETAG,gn as Wllama,ne as WllamaAbortError,g as WllamaError,_n as WllamaRealtimeSession,Be as WllamaRuntimeError,fn as encodeRealtimeAudio,sn as getHFFileSHA256,rn as getHFModelSource,Gt as isValidGgufFile};
