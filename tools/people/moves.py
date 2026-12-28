# Extra moves for the main character only (Rocketbox, MIT), packed like people.py does.
src=open('tools/people/people.py').read().split('\n')
i=next(k for k,l in enumerate(src) if l.startswith("blob="));exec('\n'.join(src[:i+1]))
j=next(k for k,l in enumerate(src) if l.startswith("def put"));k=j+1
while src[k].startswith((' ','\t')):k+=1
exec('\n'.join(src[j:k]))
a=next(k for k,l in enumerate(src) if l.startswith("def store"));b=next(k for k,l in enumerate(src) if l.startswith("for g,o in((") or l.startswith("for g,o in"))
exec('\n'.join(src[a:b]))
import base64
for n,f,s in(('look1','m_idle_look_around_01',2),('look2','m_idle_look_around_03',2),('arms','m_idle_shake_arms_01',2),('hair','m_idle_touch_hair_01',2),('stretch','m_idle_stretch_arms_01',2)):anim(n,f,s,loop=False)
anim('stand','m_idle_neutral_03',2,220)
json.dump(dict(anims=man['anims'],bin=base64.b64encode(bytes(blob)).decode()),open(OUT+'moves.json','w'),separators=(',',':'));print(len(blob))
