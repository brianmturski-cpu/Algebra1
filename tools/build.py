"""Build the live site's lab pages from the lab source files.

Usage: python3 tools/build.py <source dir>
The source dir holds rise-and-run/index.html, steady-or-not/index.html, layer-up/index.html
(the same files as the Claude artifacts). Each one is wrapped as a full web page and gets the
Turn it in button on its report screen. To add a new lab, add an entry to LABS.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HEAD = ('<!doctype html>\n<html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<script src="../config.js"></script><script src="../turnin.js"></script>'
        '</head><body style="margin:0">\n'
        '<a href="../" style="position:fixed;left:10px;bottom:10px;z-index:50;font:700 14px system-ui,sans-serif;'
        'background:#1d1b18;color:#fff;padding:8px 12px;border-radius:999px;text-decoration:none;opacity:.85">'
        '&larr; All labs</a>\n')
FOOT = '\n</body></html>\n'

# Mission labs (2.6 and 3.1 share one framework).
MISSION_SLOT = ('<div class="row"><button class="btn" type="button" id="reset">',
                '<div id="turnin"></div>\n    <div class="row"><button class="btn" type="button" id="reset">')
MISSION_MOUNT = ('let armed=false;', '''window.TurnIn&&TurnIn.mount(document.getElementById("turnin"),{lesson:%(lesson)r,module:%(module)r,name:S.name,data:()=>({
    missionsDone:done+" of "+MISSIONS.length,
    firstTry:(()=>{const a=rows.reduce((s,r)=>s+r.m.first,0),b=rows.reduce((s,r)=>s+r.m.total,0);return b?Math.round(a/b*100)+"%%":"none"})(),
    practice:flags.map(r=>r.M.t).join(", "),
    tags:[...new Set(flags.map(r=>r.M.tag))].join(", "),
    missions:rows.map(r=>({name:r.M.t,first:r.m.first,total:r.m.total,pct:r.pct,done:!!r.m.done}))
  })});
  let armed=false;''')

LAYER_SLOT = ("""'<div class="actions">'+(S.mode==='team'""", """'<div id="turnin" style="margin:16px 0"></div><div class="actions">'+(S.mode==='team'""")
LAYER_MOUNT = ("app.innerHTML=S.screen==='play'?playView():S.screen==='report'?reportView():homeView();",
               """app.innerHTML=S.screen==='play'?playView():S.screen==='report'?reportView():homeView();
  if(S.screen==='report'&&window.TurnIn){ const st=SKILLS.map(s=>({s,v:S.stats[s.id]||{tried:0,correct:0,first:0}})); const t=st.reduce((a,b)=>a+b.v.tried,0), c=st.reduce((a,b)=>a+b.v.correct,0); const weak=st.filter(x=>x.v.tried>0&&x.v.correct/x.v.tried<0.7);
    TurnIn.mount(document.getElementById('turnin'),{lesson:'review',module:'Layer Up Review',name:'',data:()=>({
      missionsDone:S.layers+' layers, '+S.done.length+' prints', firstTry:(t?Math.round(st.reduce((a,b)=>a+b.v.first,0)/t*100)+'%':'none'),
      solved:c+' of '+t, practice:weak.map(x=>x.s.id+'. '+x.s.name).join(', '), tags:[...new Set(weak.map(x=>x.s.tag))].join(', '),
      team:S.mode==='team'?S.team+(S.members.length?' ('+S.members.join(', ')+')':''):'practice',
      missions:st.filter(x=>x.v.tried>0).map(x=>({name:x.s.id+'. '+x.s.name,first:x.v.first,correct:x.v.correct,total:x.v.tried,pct:Math.round(x.v.correct/x.v.tried*100)}))
    })}); }""")

LABS = [
    ('rise-and-run', [MISSION_SLOT, MISSION_MOUNT], {'lesson': '3.1', 'module': 'Rise & Run Marble Lab'}),
    ('steady-or-not', [MISSION_SLOT, MISSION_MOUNT], {'lesson': '2.6', 'module': 'Steady or Not? Print Farm Lab'}),
    ('layer-up', [LAYER_SLOT, LAYER_MOUNT], {}),
]


def main(src):
    src = pathlib.Path(src)
    for folder, patches, vals in LABS:
        html = (src / folder / 'index.html').read_text(encoding='utf-8')
        for old, new in patches:
            if html.count(old) != 1:
                sys.exit(f'{folder}: expected one match for {old[:50]!r}, found {html.count(old)}')
            html = html.replace(old, new % vals if vals else new)
        out = ROOT / folder / 'index.html'
        out.parent.mkdir(exist_ok=True)
        out.write_text(HEAD + html + FOOT, encoding='utf-8')
        print('built', out.relative_to(ROOT))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
