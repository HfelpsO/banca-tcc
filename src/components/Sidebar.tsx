import { NavLink } from 'react-router-dom';
import type { PerfilUsuario } from '../models/Usuario';

// Itens do menu de cada perfil: [rota, texto]
const MENUS: Record<PerfilUsuario, [string, string][]> = {
  ALUNO: [
    ['/aluno', 'Meu TCC'],
    ['/aluno/pdf', 'Enviar PDF'],
    ['/aluno/banca', 'Solicitar banca'],
  ],
  PROFESSOR: [
    ['/professor', 'PDFs dos orientandos'],
    ['/professor/bancas', 'Minhas bancas'],
  ],
  COORDENADOR: [
    ['/coordenador', 'Agenda de bancas'],
    ['/coordenador/alunos', 'Alunos'],
    ['/coordenador/professores', 'Professores'],
    ['/coordenador/cursos', 'Cursos'],
    ['/coordenador/salas', 'Salas'],
    ['/coordenador/periodos', 'Períodos letivos'],
  ],
};

interface SidebarProps {
  perfil: PerfilUsuario;
}

export const Sidebar = ({ perfil }: SidebarProps) => {
  return (
    <aside className="col-md-3 col-lg-2 bg-dark p-3">
      <ul className="nav nav-pills flex-column gap-1">
        {MENUS[perfil].map(([rota, texto]) => (
          <li key={rota} className="nav-item">
            {/* "end" deixa o item ativo só na rota exata */}
            <NavLink to={rota} end className="nav-link text-white">{texto}</NavLink>
          </li>
        ))}
      </ul>
    </aside>
  );
};
