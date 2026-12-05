# Capi de perfil (voltada para a direita), em grade de voxels. Cores iguais às de makeCapi() em game/engine.js.
W, H = 30, 19
def build(hero=True):
    g = [['.']*W for _ in range(H)]
    def f(x0, y0, x1, y1, c):
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                if 0 <= x < W and 0 <= y < H: g[y][x] = c
    # corpo (barril) com anca arredondada
    f(2, 6, 19, 14, 'P'); f(1, 8, 1, 13, 'P'); f(3, 5, 17, 5, 'P')
    for x, y in [(2,6),(1,8),(1,13),(2,14)]: g[y][x] = '.'
    f(3, 5, 16, 5, 'L')                       # luz no dorso
    f(2, 14, 19, 14, 'E'); f(3, 13, 18, 13, 'E')  # barriga mais escura
    f(17, 11, 19, 12, 'L')                    # peito claro
    # pernas
    for x in (3, 7, 14, 18):
        f(x, 15, x+1, 17, 'G'); f(x, 17, x+1, 17, 'E')
    # cabeça: grande, retangular, focinho reto
    f(17, 2, 26, 10, 'P'); f(16, 3, 16, 10, 'P')
    f(18, 2, 24, 2, 'L')
    f(22, 6, 27, 10, 'E'); f(27, 5, 27, 9, 'E')   # focinho
    g[2][17] = '.'; g[2][26] = '.'; g[10][27] = '.'
    g[6][27] = 'N'                                 # narina
    f(26, 9, 27, 9, 'M')                           # boca
    f(21, 4, 22, 5, 'K'); g[4][21] = 'W'           # olho alto
    f(18, 0, 19, 1, 'E'); g[1][18] = 'R'           # orelha
    if hero:
        f(16, 6, 16, 11, 'B'); g[11][16] = 'D'          # coleira
        g[12][17] = 'S'; f(16, 13, 18, 13, 'F'); g[13][19] = 'D'   # peixinho pendurado
        f(6, 2, 12, 5, 'Q'); f(6, 2, 12, 2, 'O'); f(5, 3, 5, 5, 'Q')   # mochila
        f(9, 3, 9, 3, 'O'); f(13, 5, 13, 10, 'O')       # fivela, alça
    return [''.join(r) for r in g]
COL = dict(P='#e6b078', L='#f2c890', E='#cf945f', G='#d9a068', M='#4a2a1c', K='#1f140d', W='#ffffff', R='#c98a7a',
           N='#4a2a1c', B='#7fc0dc', D='#2f8fc4', F='#2f8fc4', S='#9aa3a8', Q='#9a5a3a', O='#7c4528')
