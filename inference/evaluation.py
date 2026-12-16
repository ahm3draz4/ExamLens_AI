"""Conservative response checks. No grade, source or split columns are inputs."""
import re

NEG = re.compile(r"\b(no|not|never|without|none|cannot|neither|\w+n['’]t)\b",re.I)
POLARITIES = (("increase","decrease"),("true","false"),("always","never"),
              ("oldest","newest"),("higher","lower"),("open","closed"),
              ("positive","negative"),("reliable","unreliable"),("equal","different"),
              ("lifo","fifo"),("yes","no"),("more","less"))
# Short equivalents that can stand alone when the reference explicitly defines the order.
ORDER = {
    'lifo': r'\b(lifo|last in first out|(?:last|newest|most recently) (?:item |element |value )?(?:is )?(?:added|pushed|inserted|removed first))\b',
    'fifo': r'\b(fifo|first in first out|(?:first|oldest|earliest) (?:item |element |value )?(?:is )?(?:added|pushed|inserted|removed first))\b'
}
def norm(s):
    return re.sub(r'\s+',' ',re.sub(r'[-,]',' ',s.lower())).strip(' .!?')
def checks(q,r,a):
    ref,ans=norm(r),norm(a)
    reasons=[]
    if r.strip() == a.strip():
        return 2, ["Your wording matches the supplied reference. Verify that the reference covers the question."]
    if bool(NEG.search(a))!=bool(NEG.search(r)):
        reasons.append('Check the negation. It may reverse the meaning of the reference.')
    rw,aw = set(ref.split()),set(ans.split())
    for a1,a2 in POLARITIES:
        if ((a1 in rw and a2 not in rw and a2 in aw) or (a2 in rw and a1 not in rw and a1 in aw)):
            reasons.append(f"Check the contrast between “{a1}” and “{a2}” in context.")
            break
    if re.search(r'\b(stack|queue)\b',q.lower()) and re.search(r'\b(order|remove|pop|dequeue|discipline)\w*',q.lower()):
        expected=[k for k,v in ORDER.items() if re.search(v,ref)]
        actual=[k for k,v in ORDER.items() if re.search(v,ans)]
        if len(expected)==1 and len(actual)==1 and not NEG.search(r+' '+a):
            if expected!=actual:
                reasons.append("Check which end comes out first. Your order appears reversed.")
            elif (ans == expected[0] or re.search(r'\b(pop|pops|remove|removes|removed|returns)\b',ans)) and not reasons and len(aw)<=14 and not re.search(r'\b(but|except|unless|or|instead)\b',ans):
                return 2, ["Your description matches the reference’s "+expected[0].upper()+" ordering. Try tracing three insertions."]
    return None,reasons
