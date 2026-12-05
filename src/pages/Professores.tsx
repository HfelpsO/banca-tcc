import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { tccService } from '../services/tccService';
import { membroBancaService } from '../services/membroBancaService';
import { agoraIso } from '../models/Formatacao';
import type { Professor, Titulacao } from '../models/Professor';

const VAZIO = {
  nome: '', email: '', siape: '', titulacao: 'MESTRE' as Titulacao, areaAtuacao: '', externo: false, instituicaoOrigem: '',
};

const TITULACOES = ['ESPECIALISTA', 'MESTRE', 'DOUTOR'].map((t) => ({ value: t, label: t }));

// RF04 — CRUD de professores (cada professor tem um usuário para fazer login)
export const Professores = () => {
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [form, setForm] = useState(VAZIO);
  const [editando, setEditando] = useState<Professor | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = () =>
    professorService.listar('?_expand=usuario')
      .then(setProfessores)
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
    const outros = professores.filter((p) => p.id !== editando?.id);
    const novosErros: Record<string, string> = {};
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!form.email.includes('@')) novosErros.email = 'Informe um e-mail válido.';
    else if (outros.some((p) => p.usuario?.email === form.email.trim())) novosErros.email = 'E-mail já cadastrado.';
    if (!form.siape.trim()) novosErros.siape = 'Informe o SIAPE.';
    else if (outros.some((p) => p.siape === form.siape.trim())) novosErros.siape = 'SIAPE já cadastrado.';
    if (!form.areaAtuacao.trim()) novosErros.areaAtuacao = 'Informe a área de atuação.';
    if (form.externo && !form.instituicaoOrigem.trim()) novosErros.instituicaoOrigem = 'Informe a instituição.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const { nome, email, ...dadosProfessor } = form;
    try {
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, { nome, email });
        await professorService.atualizar(editando.id, dadosProfessor);
        setMensagem('Professor atualizado.');
      } else {
        const usuario = await usuarioService.criar({
          nome, email, senha: '123', perfil: 'PROFESSOR', ativo: true, criadoEm: agoraIso(),
        });
        await professorService.criar({ ...dadosProfessor, usuarioId: usuario.id });
        setMensagem(`Professor cadastrado. Login: ${email} / senha: 123`);
      }
      limpar();
      carregar();
    } catch {
      setErro('Erro ao salvar o professor.');
    }
  };

  const editar = (p: Professor) => {
    setEditando(p);
    setForm({
      nome: p.usuario?.nome ?? '', email: p.usuario?.email ?? '', siape: p.siape, titulacao: p.titulacao,
      areaAtuacao: p.areaAtuacao, externo: p.externo, instituicaoOrigem: p.instituicaoOrigem,
    });
  };

  const excluir = async (p: Professor) => {
    if (!window.confirm(`Excluir o professor ${p.usuario?.nome}?`)) return;
    // não deixa excluir quem orienta TCC ou está em banca
    const tccs = await tccService.listar(`?orientadorId=${p.id}`);
    const membros = await membroBancaService.listar(`?professorId=${p.id}`);
    if (tccs.length > 0 || membros.length > 0) return setErro('Este professor orienta TCC ou participa de banca.');
    await professorService.excluir(p.id);
    await usuarioService.excluir(p.usuarioId);
    carregar();
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="mb-4">Professores</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editando ? 'Editar professor' : 'Novo professor'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
              onChange={(v) => setForm({ ...form, email: v })} />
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
            <Button onClick={salvar}>Salvar</Button>{' '}
            <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Professores cadastrados">
            <Table
              data={professores}
              columns={[
                { titulo: 'Nome', render: (p) => p.usuario?.nome },
                { titulo: 'E-mail', render: (p) => p.usuario?.email },
                { titulo: 'SIAPE', render: (p) => p.siape },
                { titulo: 'Titulação', render: (p) => p.titulacao },
                { titulo: 'Externo', render: (p) => (p.externo ? `Sim (${p.instituicaoOrigem})` : 'Não') },
              ]}
              renderActions={(p) => (
                <>
                  <Button size="sm" variant="outline-primary" onClick={() => editar(p)}>Editar</Button>{' '}
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(p)}>Excluir</Button>
                </>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
