# read the Rocketbox avatar once and keep it as plain arrays
src=open('tools/character/build.py').read().split("A=R+'Avatars/';r15")[0];exec(src)
import pickle
r,m=get(R+'Avatars/Professions/Business_Male_06/Export/Business_Male_06.fbx');print({k:len(v['P']) for k,v in m.items()},{k:r[k][:3,3].round(3).tolist() for k in('Neck','Head','blink L')})
pickle.dump((r,m),open('tools/character/face/bm06.pkl','wb'))
