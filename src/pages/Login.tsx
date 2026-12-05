import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { usuarioService } from '../services/usuarioService';

const INICIO = { ALUNO: '/aluno', PROFESSOR: '/professor', COORDENADOR: '/coordenador' };

// RF01 — Login
export const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    const novosErros: Record<string, string> = {};
    if (!email.trim()) novosErros.email = 'Informe o e-mail.';
    if (!senha) novosErros.senha = 'Informe a senha.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setCarregando(true);
    setErro('');
    try {
      const usuario = await usuarioService.entrar(email.trim(), senha);
      if (usuario) navigate(INICIO[usuario.perfil]); // redireciona conforme o perfil
      else setErro('E-mail ou senha inválidos.');
    } catch {
      setErro('Não foi possível conectar à API. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="container">
      <div className="row justify-content-center mt-5">
        <div className="col-md-6 col-lg-4">
          <h1 className="text-center mb-4">BancaTCC</h1>
          <Card title="Entrar">
            <form onSubmit={entrar} noValidate>
              {erro && <Alert variant="danger">{erro}</Alert>}
              <Input label="E-mail" name="email" type="email" value={email} onChange={setEmail} error={erros.email} />
              <Input label="Senha" name="senha" type="password" value={senha} onChange={setSenha} error={erros.senha} />
              <Button type="submit" className="w-100" disabled={carregando}>
                {carregando ? 'Entrando...' : 'Entrar'}
              </Button>
              <p className="text-center mt-3 mb-0">Não tem conta? <Link to="/cadastro">Cadastre-se</Link></p>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};
