import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { salaService } from '../services/salaService';
import { bancaService } from '../services/bancaService';
import type { Sala } from '../models/Sala';

const VAZIO = { nome: '', bloco: '', capacidade: '', possuiProjetor: false };

// RF02 — CRUD de salas
export const Salas = () => {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState(VAZIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = () =>
    salaService.listar()
      .then(setSalas)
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
    if (!form.bloco.trim()) novosErros.bloco = 'Informe o bloco.';
    if (Number(form.capacidade) <= 0) novosErros.capacidade = 'A capacidade deve ser maior que zero.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const dados = { ...form, capacidade: Number(form.capacidade) };
    try {
      if (editandoId) await salaService.atualizar(editandoId, dados);
      else await salaService.criar(dados);
      setMensagem('Sala salva.');
      limpar();
      carregar();
    } catch {
      setErro('Erro ao salvar a sala.');
    }
  };

  const editar = (s: Sala) => {
    setEditandoId(s.id);
    setForm({ nome: s.nome, bloco: s.bloco, capacidade: String(s.capacidade), possuiProjetor: s.possuiProjetor });
  };

  const excluir = async (s: Sala) => {
    if (!window.confirm(`Excluir a sala ${s.nome}?`)) return;
    // o JSON Server apagaria junto as bancas dessa sala
    if ((await bancaService.listar(`?salaId=${s.id}`)).length > 0) return setErro('Esta sala é usada em bancas.');
    await salaService.excluir(s.id);
    carregar();
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="mb-4">Salas</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar sala' : 'Nova sala'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="Bloco" name="bloco" value={form.bloco} error={erros.bloco}
              onChange={(v) => setForm({ ...form, bloco: v })} />
            <Input label="Capacidade" name="capacidade" type="number" value={form.capacidade} error={erros.capacidade}
              onChange={(v) => setForm({ ...form, capacidade: v })} />
            <Checkbox label="Possui projetor" name="possuiProjetor" checked={form.possuiProjetor}
              onChange={(v) => setForm({ ...form, possuiProjetor: v })} />
            <Button onClick={salvar}>Salvar</Button>{' '}
            <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Salas cadastradas">
            <Table
              data={salas}
              columns={[
                { titulo: 'Nome', render: (s) => s.nome },
                { titulo: 'Bloco', render: (s) => s.bloco },
                { titulo: 'Capacidade', render: (s) => s.capacidade },
                { titulo: 'Projetor', render: (s) => (s.possuiProjetor ? 'Sim' : 'Não') },
              ]}
              renderActions={(s) => (
                <>
                  <Button size="sm" variant="outline-primary" onClick={() => editar(s)}>Editar</Button>{' '}
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(s)}>Excluir</Button>
                </>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
