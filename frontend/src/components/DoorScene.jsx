/** Porta 3D da demonstração. Clique = abre/fecha (ou tenta, se estiver trancada). */
export default function DoorScene({ door, shaking, onShakeEnd, onClick }) {
  return (
    <div className="scene">
      <div className={'frame' + (door.open ? ' open' : '')}>
        <button
          type="button"
          aria-label={door.open ? 'Fechar a porta' : 'Abrir a porta'}
          className={'door' + (door.open ? ' open' : '') + (shaking ? ' shake' : '')}
          onClick={onClick}
          onAnimationEnd={onShakeEnd}
        >
          <span className="knob" />
          <span className="badge">{door.locked ? '🔒' : '🔓'}</span>
        </button>
      </div>
    </div>
  );
}
