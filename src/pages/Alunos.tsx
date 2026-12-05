import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { alunoService } from '../services/alunoService';
import { cursoService } from '../services/cursoService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import { agoraIso } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { Curso } from '../models/Curso';

const VAZIO = { nome: '', email: '', matricula: '', cursoId: '' };

// Cadastro de alunos (cada aluno tem um usuário para fazer login)
export const Alunos = () => {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [form, setForm] = useState(VAZIO);
  const [editando, setEditando] = useState<Aluno | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = () =>
    Promise.all([alunoService.listar('?_expand=usuario'), cursoService.listar()])
      .then(([listaAlunos, listaCursos]) => {
        setAlunos(listaAlunos);
        setCursos(listaCursos);
      })
      .catch(() => setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.'))
      .finally(() => setCarregando(false));

  useEffect(() => {
    carregar();
  }, []);

  const limpar = () => {
    setForm(VAZIO);
    setEditando(null);
    setErros({});
  };

  const salvar = async () => {
    const outros = alunos.filter((a) => a.id !== editando?.id);
    const novosErros: Record<string, string> = {};
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!form.email.includes('@')) novosErros.email = 'Informe um e-mail válido.';
    else if (outros.some((a) => a.usuario?.email === form.email.trim())) novosErros.email = 'E-mail já cadastrado.';
    if (!form.matricula.trim()) novosErros.matricula = 'Informe a matrícula.';
    else if (outros.some((a) => a.matricula === form.matricula.trim())) novosErros.matricula = 'Matrícula já cadastrada.';
    if (!form.cursoId) novosErros.cursoId = 'Selecione o curso (cadastre um em Cursos).';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const nome = form.nome.trim();
    const email = form.email.trim();
    const dadosAluno = { matricula: form.matricula.trim(), cursoId: Number(form.cursoId) };
    try {
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, { nome, email });
        await alunoService.atualizar(editando.id, dadosAluno);
        setMensagem('Aluno atualizado.');
      } else {
        const usuario = await usuarioService.criar({
          nome, email, senha: '123', perfil: 'ALUNO', ativo: true, criadoEm: agoraIso(),
        });
        await alunoService.criar({ ...dadosAluno, usuarioId: usuario.id });
        setMensagem(`Aluno cadastrado. Login: ${email} / senha: 123`);
      }
      limpar();
      carregar();
    } catch {
      setErro('Erro ao salvar o aluno.');
    }
  };

  const editar = (a: Aluno) => {
    setEditando(a);
    setForm({ nome: a.usuario?.nome ?? '', email: a.usuario?.email ?? '', matricula: a.matricula, cursoId: String(a.cursoId) });
  };

  const excluir = async (a: Aluno) => {
    if (!window.confirm(`Excluir o aluno ${a.usuario?.nome}?`)) return;
    // o JSON Server apagaria junto o TCC do aluno
    if ((await tccService.listar(`?alunoId=${a.id}`)).length > 0) return setErro('Este aluno já tem TCC.');
    await alunoService.excluir(a.id);
    await usuarioService.excluir(a.usuarioId);
    carregar();
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="mb-4">Alunos</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editando ? 'Editar aluno' : 'Novo aluno'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
              onChange={(v) => setForm({ ...form, email: v })} />
            <Input label="Matrícula" name="matricula" value={form.matricula} error={erros.matricula}
              onChange={(v) => setForm({ ...form, matricula: v })} />
            <Select label="Curso" name="cursoId" value={form.cursoId} error={erros.cursoId} placeholder="Selecione..."
              options={cursos.map((c) => ({ value: String(c.id), label: c.nome }))}
              onChange={(v) => setForm({ ...form, cursoId: v })} />
            <Button onClick={salvar}>Salvar</Button>{' '}
            <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Alunos cadastrados">
            <Table
              data={alunos}
              columns={[
                { titulo: 'Nome', render: (a) => a.usuario?.nome },
                { titulo: 'E-mail', render: (a) => a.usuario?.email },
                { titulo: 'Matrícula', render: (a) => a.matricula },
                { titulo: 'Curso', render: (a) => cursos.find((c) => c.id === a.cursoId)?.nome },
              ]}
              renderActions={(a) => (
                <>
                  <Button size="sm" variant="outline-primary" onClick={() => editar(a)}>Editar</Button>{' '}
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(a)}>Excluir</Button>
                </>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
