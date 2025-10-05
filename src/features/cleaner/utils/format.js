export function fmtBytes(n) {
    const units = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ'];
    let i = 0;
    let x = n;
    while (x >= 1024 && i < units.length - 1) {
        x /= 1024;
        i++;
    }
    return `${x.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
export function fmtDate(ts) {
    if (!ts)
        return '—';
    const d = new Date(ts);
    try {
        return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
    }
    catch {
        return d.toISOString().slice(0, 10);
    }
}
