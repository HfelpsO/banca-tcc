import type { Usuario } from '../models/Usuario';

interface NavbarProps {
  usuario: Usuario;
  onSair: () => void;
}

export const Navbar = ({ usuario, onSair }: NavbarProps) => {
  return (
    <nav className="navbar bg-white border-bottom px-4">
      <span className="navbar-brand fw-bold">BancaTCC</span>
      <div className="d-flex align-items-center gap-3">
        <span>{usuario.nome} ({usuario.perfil})</span>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onSair}>Sair</button>
      </div>
    </nav>
  );
};
