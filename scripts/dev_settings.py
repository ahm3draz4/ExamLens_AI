"""Set up private localhost-only development settings without printing secrets."""
import os,secrets
from pathlib import Path
path=Path(__file__).resolve().parents[1]/'webapp/.env.local'
with os.fdopen(os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w') as f:
    print('EXAMLENS_LOCAL=1','AUTH_SECRET='+secrets.token_urlsafe(48),
          'INFERENCE_TOKEN='+secrets.token_urlsafe(48),'INFERENCE_URL=http://127.0.0.1:7860',sep='\n',file=f)
