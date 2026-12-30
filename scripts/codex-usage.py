# What a Codex session cost: steps, tokens read again, share of the 5-hour limit. python3 scripts/codex-usage.py ~/.codex*/sessions/<y>/<m>/<d>/<file>.jsonl
import json,sys,collections
for f in sys.argv[1:]:
    calls=0;last=None;first=None;kinds=collections.Counter();size=collections.Counter();ctx=[];model=None;r0=r1=None;t0=t1=None;names={}
    for l in open(f):
        try:d=json.loads(l)
        except:continue
        p=d.get('payload') or {}
        t=p.get('type');t1=d.get('timestamp');t0=t0 or t1
        if p.get('model'):model=p['model']
        if t=='token_count':
            i=p.get('info') or {}
            u=i.get('last_token_usage') or {}
            if u: calls+=1;ctx.append((u.get('input_tokens',0),u.get('cached_input_tokens',0),u.get('output_tokens',0)))
            r=(p.get('rate_limits') or {}).get('primary') or {}
            if r.get('used_percent') is not None:
                r0=r['used_percent'] if r0 is None else r0;r1=r['used_percent']
        elif t in('function_call','custom_tool_call'):
            kinds[p.get('name')]+=1;names[p.get('call_id')]=str(p.get('arguments') or p.get('input'))[:90]
        elif t in('function_call_output','custom_tool_call_output'):
            size[names.get(p.get('call_id'),'?')]+=len(json.dumps(p.get('output')))
    if not ctx: continue
    I=sum(c[0] for c in ctx);C=sum(c[1] for c in ctx);O=sum(c[2] for c in ctx)
    print(f.split('/')[-1][:32],model,t0[11:16],t1[11:16],'calls',calls,'in %.2fM cached %.2fM fresh %.0fK out %.1fK'%(I/1e6,C/1e6,(I-C)/1e3,O/1e3),'ctx first %dK max %dK'%(ctx[0][0]/1e3,max(c[0] for c in ctx)/1e3),'limit used',r0,'->',r1)
    for k,v in size.most_common(6): print('    %6.0fK chars'%(v/1e3),k)
