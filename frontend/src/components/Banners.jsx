import { LOW } from '../util.js';

/** Avisos de energia para uma porta (ou para a pior situação entre várias). */
export default function Banners({ doors }) {
  const emerg = doors.some(d => d.emerg);
  const low = doors.filter(d => d.bat <= LOW);
  return (
    <>
      {emerg && <div className="banner warn">⚡ Usando energia de emergência</div>}
      {low.map(d => <div key={d.id} className="banner bad">🪫 Bateria baixa{doors.length > 1 ? ' em ' + d.name : ''}: {d.bat}%</div>)}
    </>
  );
}
