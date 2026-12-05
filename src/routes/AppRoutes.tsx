import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { usuarioService } from '../services/usuarioService';
import type { PerfilUsuario } from '../models/Usuario';
import { Login } from '../pages/Login';
import { Cadastro } from '../pages/Cadastro';
import { CadastroTcc } from '../pages/CadastroTcc';
import { EnvioPdf } from '../pages/EnvioPdf';
import { SolicitarBanca } from '../pages/SolicitarBanca';
import { ArquivosOrientandos } from '../pages/ArquivosOrientandos';
import { MinhasBancas } from '../pages/MinhasBancas';
import { AvaliacaoBanca } from '../pages/AvaliacaoBanca';
import { AgendaBancas } from '../pages/AgendaBancas';
import { Alunos } from '../pages/Alunos';
import { Professores } from '../pages/Professores';
import { Cursos } from '../pages/Cursos';
import { Salas } from '../pages/Salas';
import { Periodos } from '../pages/Periodos';

// Página inicial de cada perfil
const INICIO: Record<PerfilUsuario, string> = {
  ALUNO: '/aluno',
  PROFESSOR: '/professor',
  COORDENADOR: '/coordenador',
};

// Moldura das páginas internas: só abre para o perfil certo
const AreaRestrita = ({ perfil }: { perfil: PerfilUsuario }) => {
  const usuario = usuarioService.usuarioLogado();
  const navigate = useNavigate();
  if (!usuario) return <Navigate to="/login" />;
  if (usuario.perfil !== perfil) return <Navigate to={INICIO[usuario.perfil]} />;

  const sair = () => {
    usuarioService.sair();
    navigate('/login');
  };

  return (
    <>
      <Navbar usuario={usuario} onSair={sair} />
      <div className="container-fluid">
        <div className="row min-vh-100">
          <Sidebar perfil={perfil} />
          <main className="col-md-9 col-lg-10 p-4">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export const AppRoutes = () => {
  const usuario = usuarioService.usuarioLogado();
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />

      <Route element={<AreaRestrita perfil="ALUNO" />}>
        <Route path="/aluno" element={<CadastroTcc />} />
        <Route path="/aluno/pdf" element={<EnvioPdf />} />
        <Route path="/aluno/banca" element={<SolicitarBanca />} />
      </Route>

      <Route element={<AreaRestrita perfil="PROFESSOR" />}>
        <Route path="/professor" element={<ArquivosOrientandos />} />
        <Route path="/professor/bancas" element={<MinhasBancas />} />
        <Route path="/professor/bancas/:id" element={<AvaliacaoBanca />} />
      </Route>

      <Route element={<AreaRestrita perfil="COORDENADOR" />}>
        <Route path="/coordenador" element={<AgendaBancas />} />
        <Route path="/coordenador/alunos" element={<Alunos />} />
        <Route path="/coordenador/professores" element={<Professores />} />
        <Route path="/coordenador/cursos" element={<Cursos />} />
        <Route path="/coordenador/salas" element={<Salas />} />
        <Route path="/coordenador/periodos" element={<Periodos />} />
      </Route>

      <Route path="*" element={<Navigate to={usuario ? INICIO[usuario.perfil] : '/login'} />} />
    </Routes>
  );
};

