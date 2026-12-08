# macOS-only manual browser harness; no Chrome permissions are installed.
import json,subprocess,sys,argparse
p=argparse.ArgumentParser();p.add_argument('--pid',type=int,required=True);p.add_argument('--tab',required=True);p.add_argument('--window',required=True);a=p.parse_args();code=sys.stdin.read()
main='(()=>{try{const result=(()=>{'+code+'\n})();document.documentElement.dataset.chirpMainResult=JSON.stringify({ok:true,result:result===undefined?null:result});}catch(e){document.documentElement.dataset.chirpMainResult=JSON.stringify({ok:false,error:String(e)});}})();'
bridge='(()=>{delete document.documentElement.dataset.chirpMainResult;const s=document.createElement("script");s.textContent='+json.dumps(main)+';document.documentElement.append(s);s.remove();return document.documentElement.dataset.chirpMainResult||JSON.stringify({bridgeBlocked:true});})()'
data={'pid':a.pid,'windowId':a.window,'tabId':a.tab,'code':bridge}
script='function run(argv){const a=JSON.parse(argv[0]);return Application(a.pid).windows.byId(a.windowId).tabs.byId(a.tabId).execute({javascript:a.code});}'
r=subprocess.run(['osascript','-l','JavaScript','-e',script,json.dumps(data)],capture_output=True,text=True);print(r.stdout,end='');print(r.stderr,end='',file=sys.stderr);sys.exit(r.returncode)
