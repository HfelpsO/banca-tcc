import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import { formatarData } from '../models/Formatacao';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';

const VAZIO = { descricao: '', inicioAgendamento: '', fimAgendamento: '', prazoEnvioPreBanca: '', prazoEnvioVersaoFinal: '' };

// RF03 — CRUD de períodos letivos
export const Periodos = () => {
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [form, setForm] = useState(VAZIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = () =>
    periodoService.listar()
      .then(setPeriodos)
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
    if (!form.descricao.trim()) novosErros.descricao = 'Informe a descrição (ex.: 2026-2).';
    if (!form.inicioAgendamento) novosErros.inicioAgendamento = 'Informe a data.';
    if (!form.fimAgendamento) novosErros.fimAgendamento = 'Informe a data.';
    else if (form.fimAgendamento < form.inicioAgendamento) novosErros.fimAgendamento = 'O fim deve ser depois do início.';
    if (!form.prazoEnvioPreBanca) novosErros.prazoEnvioPreBanca = 'Informe a data.';
    if (!form.prazoEnvioVersaoFinal) novosErros.prazoEnvioVersaoFinal = 'Informe a data.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    try {
      if (editandoId) await periodoService.atualizar(editandoId, form);
      else await periodoService.criar(form);
      setMensagem('Período salvo.');
      limpar();
      carregar();
    } catch {
      setErro('Erro ao salvar o período.');
    }
  };

  const editar = (p: PeriodoLetivo) => {
    setEditandoId(p.id);
    setForm({
      descricao: p.descricao, inicioAgendamento: p.inicioAgendamento, fimAgendamento: p.fimAgendamento,
      prazoEnvioPreBanca: p.prazoEnvioPreBanca, prazoEnvioVersaoFinal: p.prazoEnvioVersaoFinal,
    });
  };

  const excluir = async (p: PeriodoLetivo) => {
    if (!window.confirm(`Excluir o período ${p.descricao}?`)) return;
    // o JSON Server apagaria junto os TCCs desse período
    if ((await tccService.listar(`?periodoId=${p.id}`)).length > 0) return setErro('Este período tem TCCs.');
    await periodoService.excluir(p.id);
    carregar();
  };

  if (carregando) return <Spinner />;

  // atalho para os campos de data
  const campoData = (label: string, nome: keyof typeof VAZIO) => (
    <Input label={label} name={nome} type="date" value={form[nome]} error={erros[nome]}
      onChange={(v) => setForm({ ...form, [nome]: v })} />
  );

  return (
    <>
      <h2 className="mb-4">Períodos letivos</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar período' : 'Novo período'}>
            <Input label="Descrição" name="descricao" value={form.descricao} error={erros.descricao}
              placeholder="2026-2" onChange={(v) => setForm({ ...form, descricao: v })} />
            {campoData('Início do agendamento', 'inicioAgendamento')}
            {campoData('Fim do agendamento', 'fimAgendamento')}
            {campoData('Prazo do PDF pré-banca', 'prazoEnvioPreBanca')}
            {campoData('Prazo da versão final', 'prazoEnvioVersaoFinal')}
            <Button onClick={salvar}>Salvar</Button>{' '}
            <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Períodos cadastrados">
            <Table
              data={periodos}
              columns={[
                { titulo: 'Período', render: (p) => p.descricao },
                { titulo: 'Agendamento', render: (p) => `${formatarData(p.inicioAgendamento)} a ${formatarData(p.fimAgendamento)}` },
                { titulo: 'Pré-banca', render: (p) => formatarData(p.prazoEnvioPreBanca) },
                { titulo: 'Versão final', render: (p) => formatarData(p.prazoEnvioVersaoFinal) },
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
