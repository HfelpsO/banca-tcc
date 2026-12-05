import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import { cursoService } from '../services/cursoService';
import { agoraIso } from '../models/Formatacao';
import type { Curso } from '../models/Curso';
import type { Titulacao } from '../models/Professor';

type PerfilCadastro = 'ALUNO' | 'PROFESSOR';

const VAZIO = {
  perfil: 'ALUNO' as PerfilCadastro, nome: '', email: '', senha: '', confirmarSenha: '',
  matricula: '', cursoId: '',
  siape: '', titulacao: 'MESTRE' as Titulacao, areaAtuacao: '', externo: false, instituicaoOrigem: '',
};

const PERFIS = [{ value: 'ALUNO', label: 'Aluno' }, { value: 'PROFESSOR', label: 'Professor' }];
const TITULACOES = ['ESPECIALISTA', 'MESTRE', 'DOUTOR'].map((t) => ({ value: t, label: t }));

// Autocadastro de aluno ou professor (tela pública, antes do login)
export const Cadastro = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(VAZIO);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    cursoService.listar()
      .then(setCursos)
      .catch(() => setErro('Não foi possível conectar à API. Verifique se o "npm run api" está rodando.'));
  }, []);

  const ehAluno = form.perfil === 'ALUNO';

  const cadastrar = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    const novosErros: Record<string, string> = {};
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!form.email.includes('@')) novosErros.email = 'Informe um e-mail válido.';
    if (form.senha.length < 3) novosErros.senha = 'A senha deve ter pelo menos 3 caracteres.';
    if (form.confirmarSenha !== form.senha) novosErros.confirmarSenha = 'As senhas não conferem.';
    if (ehAluno) {
      if (!form.matricula.trim()) novosErros.matricula = 'Informe a matrícula.';
      if (!form.cursoId) novosErros.cursoId = 'Selecione o curso.';
    } else {
      if (!form.siape.trim()) novosErros.siape = 'Informe o SIAPE.';
      if (!form.areaAtuacao.trim()) novosErros.areaAtuacao = 'Informe a área de atuação.';
      if (form.externo && !form.instituicaoOrigem.trim()) novosErros.instituicaoOrigem = 'Informe a instituição.';
    }
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      // e-mail, matrícula e SIAPE não podem repetir (UK no MER)
      const email = form.email.trim();
      if ((await usuarioService.listar(`?email=${encodeURIComponent(email)}`)).length > 0) {
        setErros({ email: 'E-mail já cadastrado.' });
        return;
      }
      if (ehAluno && (await alunoService.listar(`?matricula=${encodeURIComponent(form.matricula.trim())}`)).length > 0) {
        setErros({ matricula: 'Matrícula já cadastrada.' });
        return;
      }
      if (!ehAluno && (await professorService.listar(`?siape=${encodeURIComponent(form.siape.trim())}`)).length > 0) {
        setErros({ siape: 'SIAPE já cadastrado.' });
        return;
      }

      // primeiro cria o usuário (login) e depois o aluno ou professor ligado a ele
      const usuario = await usuarioService.criar({
        nome: form.nome.trim(), email, senha: form.senha, perfil: form.perfil, ativo: true, criadoEm: agoraIso(),
      });
      if (ehAluno) {
        await alunoService.criar({ usuarioId: usuario.id, matricula: form.matricula.trim(), cursoId: Number(form.cursoId) });
      } else {
        await professorService.criar({
          usuarioId: usuario.id, siape: form.siape.trim(), titulacao: form.titulacao, areaAtuacao: form.areaAtuacao.trim(),
          externo: form.externo, instituicaoOrigem: form.externo ? form.instituicaoOrigem.trim() : '',
        });
      }

      // já entra no sistema
      await usuarioService.entrar(email, form.senha);
      navigate(ehAluno ? '/aluno' : '/professor');
    } catch {
      setErro('Erro ao fazer o cadastro.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="container">
      <div className="row justify-content-center my-5">
        <div className="col-md-8 col-lg-6">
          <h1 className="text-center mb-4">BancaTCC</h1>
          <Card title="Criar conta">
            <form onSubmit={cadastrar} noValidate>
              {erro && <Alert variant="danger">{erro}</Alert>}
              <Select label="Sou" name="perfil" value={form.perfil} options={PERFIS}
                onChange={(v) => setForm({ ...form, perfil: v as PerfilCadastro })} />
              <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
                onChange={(v) => setForm({ ...form, nome: v })} />
              <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
                onChange={(v) => setForm({ ...form, email: v })} />
              <div className="row">
                <div className="col-sm-6">
                  <Input label="Senha" name="senha" type="password" value={form.senha} error={erros.senha}
                    onChange={(v) => setForm({ ...form, senha: v })} />
                </div>
                <div className="col-sm-6">
                  <Input label="Confirmar senha" name="confirmarSenha" type="password" value={form.confirmarSenha}
                    error={erros.confirmarSenha} onChange={(v) => setForm({ ...form, confirmarSenha: v })} />
                </div>
              </div>

              {ehAluno ? (
                <>
                  <Input label="Matrícula" name="matricula" value={form.matricula} error={erros.matricula}
                    onChange={(v) => setForm({ ...form, matricula: v })} />
                  <Select label="Curso" name="cursoId" value={form.cursoId} placeholder="Selecione..."
                    error={erros.cursoId || (cursos.length === 0 ? 'Nenhum curso cadastrado. Peça ao coordenador.' : '')}
                    options={cursos.map((c) => ({ value: String(c.id), label: c.nome }))}
                    onChange={(v) => setForm({ ...form, cursoId: v })} />
                </>
              ) : (
                <>
                  <Input label="SIAPE" name="siape" value={form.siape} error={erros.siape}
                    onChange={(v) => setForm({ ...form, siape: v })} />
                  <Select label="Titulação" name="titulacao" value={form.titulacao} options={TITULACOES}
                    onChange={(v) => setForm({ ...form, titulacao: v as Titulacao })} />
                  <Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} error={erros.areaAtuacao}
                    onChange={(v) => setForm({ ...form, areaAtuacao: v })} />
                  <Checkbox label="Membro externo à instituição" name="externo" checked={form.externo}
                    onChange={(v) => setForm({ ...form, externo: v })} />
                  {form.externo && (
                    <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem}
                      error={erros.instituicaoOrigem} onChange={(v) => setForm({ ...form, instituicaoOrigem: v })} />
                  )}
                </>
              )}

              <Button type="submit" className="w-100" disabled={salvando}>
                {salvando ? 'Cadastrando...' : 'Cadastrar'}
              </Button>
              <p className="text-center mt-3 mb-0">Já tem conta? <Link to="/login">Entrar</Link></p>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};
