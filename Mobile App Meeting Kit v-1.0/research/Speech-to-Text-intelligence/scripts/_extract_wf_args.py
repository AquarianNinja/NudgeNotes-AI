import json, re, sys, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
calls = {}   # tool_use_id -> (name, args)
runs = {}    # tool_use_id -> runId
for line in open(src, encoding='utf-8', errors='replace'):
    try: d = json.loads(line)
    except Exception: continue
    msg = d.get('message') or {}
    content = msg.get('content')
    if not isinstance(content, list): continue
    for c in content:
        if not isinstance(c, dict): continue
        if c.get('type') == 'tool_use' and c.get('name') == 'Workflow':
            inp = c.get('input') or {}
            name = None
            s = inp.get('script') or ''
            m = re.search(r"name:\s*'([^']+)'", s)
            if m: name = m.group(1)
            elif inp.get('scriptPath'):
                name = re.sub(r'-wf_[0-9a-f\-]+\.js$', '', os.path.basename(inp['scriptPath']))
            calls[c['id']] = (name, inp.get('args'), inp.get('resumeFromRunId'))
        if c.get('type') == 'tool_result' and c.get('tool_use_id') in calls:
            txt = json.dumps(c.get('content'))
            m = re.search(r'(wf_[0-9a-f]{8}-[0-9a-f]{3})', txt)
            if m: runs[c['tool_use_id']] = m.group(1)
seen = {}
for tid, (name, args, resume) in calls.items():
    rid = runs.get(tid, '?')
    print(f"{rid}  {name}  args={'yes' if args is not None else 'no'}  resume={resume}")
    if name and args is not None:
        seen[name] = (rid, args)
for name, (rid, args) in seen.items():
    with open(os.path.join(out, f"{name}.args.json"), 'w', encoding='utf-8') as f:
        json.dump({"run_id": rid, "args": args}, f, ensure_ascii=False, indent=1)
print('saved', sorted(seen))
