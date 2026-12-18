// 山海来信：每张牌的金色线描（原创，按古书原文画）。有画的牌在这里登记。
export const ART = new Set(['jw', 'dj', 'nw'])
export const artOf = (id) => (ART.has(id) ? '/static/oracle/' + id + '.svg' : '')
