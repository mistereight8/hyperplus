import cv2,sys
def griglia(im,x0,y0,x1,y1,k,passo=20):
    a=cv2.resize(im[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
    for x in range((x0+passo-1)//passo*passo,x1,passo):
        X=(x-x0)*k;cv2.line(a,(X,0),(X,8),(255,255,255),1)
        cv2.putText(a,str(x),(X+2,12),0,.4,(0,0,0),3);cv2.putText(a,str(x),(X+2,12),0,.4,(255,255,255),1)
    for y in range((y0+passo-1)//passo*passo,y1,passo):
        Y=(y-y0)*k;cv2.line(a,(0,Y),(8,Y),(255,255,255),1)
        cv2.putText(a,str(y),(10,Y+4),0,.4,(0,0,0),3);cv2.putText(a,str(y),(10,Y+4),0,.4,(255,255,255),1)
    return a
if __name__=='__main__':
    f,o,x0,y0,x1,y1,k=sys.argv[1:8]
    cv2.imwrite(o,griglia(cv2.imread(f),*map(int,(x0,y0,x1,y1,k))))
