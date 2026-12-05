import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { cursoService } from '../services/cursoService';
import { alunoService } from '../services/alunoService';
import { usuarioService } from '../services/usuarioService';
import type { Curso } from '../models/Curso';

const VAZIO = { nome: '', codigo: '' };

// Cadastro de cursos (o aluno precisa de um curso)
export const Cursos = () => {
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [form, setForm] = useState(VAZIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = () =>
    cursoService.listar()
      .then(setCursos)
      .catch(() => setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.'))
      .finally(() => setCarregando(false));

  useEffect(() => {
    carregar();
  }, []);

  const limpar = () => {
    setForm(VAZIO);
    setEditandoId(null);
    setErros({});
  };

  const salvar = async () => {
    const novosErros: Record<string, string> = {};
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!form.codigo.trim()) novosErros.codigo = 'Informe o código.';
    else if (cursos.some((c) => c.codigo === form.codigo.trim() && c.id !== editandoId)) {
      novosErros.codigo = 'Já existe um curso com esse código.';
    }
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const dados = { nome: form.nome.trim(), codigo: form.codigo.trim(), coordenadorId: usuarioService.usuarioLogado()!.id };
    try {
      if (editandoId) await cursoService.atualizar(editandoId, dados);
      else await cursoService.criar(dados);
      setMensagem('Curso salvo.');
      limpar();
      carregar();
    } catch {
      setErro('Erro ao salvar o curso.');
    }
  };

  const excluir = async (c: Curso) => {
    if (!window.confirm(`Excluir o curso ${c.nome}?`)) return;
    // o JSON Server apagaria junto os alunos desse curso
    if ((await alunoService.listar(`?cursoId=${c.id}`)).length > 0) return setErro('Este curso tem alunos.');
    await cursoService.excluir(c.id);
    carregar();
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="mb-4">Cursos</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar curso' : 'Novo curso'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="Código" name="codigo" value={form.codigo} error={erros.codigo} placeholder="Ex.: CC"
              onChange={(v) => setForm({ ...form, codigo: v })} />
            <Button onClick={salvar}>Salvar</Button>{' '}
            <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Cursos cadastrados">
            <Table
              data={cursos}
              columns={[
                { titulo: 'Nome', render: (c) => c.nome },
                { titulo: 'Código', render: (c) => c.codigo },
              ]}
              renderActions={(c) => (
                <>
                  <Button size="sm" variant="outline-primary"
                    onClick={() => { setEditandoId(c.id); setForm({ nome: c.nome, codigo: c.codigo }); }}>Editar</Button>{' '}
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(c)}>Excluir</Button>
                </>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
