import { LOW } from '../util.js';

/** Avisos de energia de todas as portas. Aparecem em qualquer tela enquanto a situação durar. */
export default function Banners({ doors }) {
  const many = doors.length > 1;
  const of = d => (many ? ' em ' + d.name : '');
  return (
    <>
      {doors.filter(d => d.noPower).map(d => (
        <div key={'n' + d.id} className="banner bad">🚫 Sem energia{of(d)}: a fechadura não responde. Use a abertura manual.</div>
      ))}
      {doors.filter(d => d.emerg).map(d => (
        <div key={'e' + d.id} className="banner warn">⚡ Usando energia de emergência{of(d)} (bateria {d.bat}%)</div>
      ))}
      {doors.filter(d => d.bat <= LOW && !d.noPower).map(d => (
        <div key={'l' + d.id} className="banner bad">🪫 Bateria baixa{of(d)}: {d.bat}%</div>
      ))}
    </>
  );
}
