import subprocess,re,json,hashlib
from pathlib import Path
run=lambda *a:subprocess.check_output(['git',*a])
refs=run('ls-remote','origin').decode().splitlines()
known=[]
for row in refs:
    sha,ref=row.split()
    if subprocess.run(['git','cat-file','-e',sha],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0:known.append(sha)
targets=['21eed393d7d0fe25ba6dbb431f1467c4ac63e978','33ed6a8e350e15b696607d4f57b45a5e574c39d2']
args=[*targets,'--not',*known]
commits=run('rev-list',*args).decode().splitlines()
objects=run('rev-list','--objects',*args).decode().splitlines()
patterns={'private_key':rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----','github_token':rb'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b','aws_key':rb'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b','provider_key':rb'\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{35,}\b','credential_url':rb'https?://[^\s/<>:]+:[^\s/<>@]+@','secret_assignment':rb'(?i)(?:api[_-]?key|client[_-]?secret|access[_-]?token|password)\s*[:=]\s*[\x22\x27][A-Za-z0-9_+/=-]{20,}[\x22\x27]'}
hits=[];personal=[];n=0;binary=0
for row in objects:
    parts=row.split(' ',1);sha=parts[0];path=parts[1] if len(parts)>1 else '(commit metadata)'
    typ=run('cat-file','-t',sha).decode().strip()
    if typ not in ['blob','commit']:continue
    data=run('cat-file',typ,sha);n+=1
    if typ=='blob' and b'\0' in data[:8192]:binary+=1
    for category,pat in patterns.items():
        if re.search(pat,data):hits.append({'object':sha,'path':path,'category':category})
    cats=[]
    if re.search(rb'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}',data):cats.append('email-like metadata or text')
    if re.search(rb'(?:C:[/\\]Users[/\\]|/Users/|/home/)',data):cats.append('local workstation path')
    if re.search(rb'(?i)(?:social security|credit.card.number|routing.number|BEGIN.*PRIVATE KEY)',data):cats.append('sensitive phrase requiring review')
    if cats:personal.append({'object':sha,'path':path,'categories':cats})
out={'targets':targets,'remoteRefCount':len(refs),'knownRemoteTips':len(set(known)),'outgoingCommits':commits,'objectsScanned':n,'binaryBlobs':binary,'credentialFindings':hits,'personalMetadataFindings':personal,'method':'Reachability difference against all advertised origin tips available locally. Raw commit objects and blobs scanned without printing matched values. Binary contents scanned as bytes.'}
p=Path('docs/qa/connected-review');p.mkdir(parents=True,exist_ok=True)
(p/'backup-scan.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({'commits':len(commits),'objectsScanned':n,'binaryBlobs':binary,'credentials':hits,'personal':personal},indent=2))
