// 山海来信：每张牌的金色线描（原创，按古书原文画，tools/art/<id>.py 画出 src/static/oracle/<id>.svg）。有画的牌在这里登记。
export const ART = new Set('fh,jw,le,by,gg,lu,wy,yz,lw,zh,tg,dj,hu,qt,dh,bo,bi,qn,ya,tm,mj,hl,dk,tt,ff,ku,zl,zw,jl,km,yl,ch,nw,xw,xh,cx,ce,jv,nb,wl,xf,sg,lz,ny,qv,xm,ls,zn'.split(','))
export const artOf = (id) => (ART.has(id) ? '/static/oracle/' + id + '.svg' : '')
