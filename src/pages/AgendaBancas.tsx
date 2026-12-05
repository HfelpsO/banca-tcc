import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { bancaService } from '../services/bancaService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { buscarConflitoDeSala } from '../models/Banca';
import { formatarDataHora } from '../models/Formatacao';
import type { Banca, StatusBanca } from '../models/Banca';
import type { Sala } from '../models/Sala';

const STATUS = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA', 'REALIZADA', 'CANCELADA'].map((s) => ({ value: s, label: s }));

// RF12 — Agenda de bancas com filtro por status (confirmar, reagendar e cancelar)
export const AgendaBancas = () => {
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [filtro, setFiltro] = useState('');
  const [reagendando, setReagendando] = useState<Banca | null>(null);
  const [novaData, setNovaData] = useState('');
  const [novaSala, setNovaSala] = useState('');
  const [erroModal, setErroModal] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = () =>
    Promise.all([bancaService.listar('?_expand=tcc&_expand=sala&_sort=dataHoraInicio'), salaService.listar()])
      .then(([listaBancas, listaSalas]) => {
        setBancas(listaBancas);
        setSalas(listaSalas);
      })
      .catch(() => setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.'))
      .finally(() => setCarregando(false));

  useEffect(() => {
    carregar();
  }, []);

  const mudarStatus = async (b: Banca, status: StatusBanca) => {
    if (status === 'CANCELADA' && !window.confirm('Cancelar esta banca?')) return;
    await bancaService.atualizar(b.id, { status });
    // cancelada: o aluno pode pedir outra banca
    if (status === 'CANCELADA') await tccService.atualizar(b.tccId, { status: 'APTO_BANCA' });
    setMensagem(`Banca ${status.toLowerCase()}.`);
    carregar();
  };

  const abrirReagendamento = (b: Banca) => {
    setReagendando(b);
    setNovaData(b.dataHoraInicio.substring(0, 16));
    setNovaSala(b.salaId ? String(b.salaId) : '');
    setErroModal('');
  };

  const reagendar = async () => {
    if (!reagendando) return;
    const precisaSala = reagendando.modalidade !== 'REMOTA';
    const dataHoraInicio = novaData + ':00';
    if (!novaData) return setErroModal('Informe a nova data e hora.');
    if (precisaSala && !novaSala) return setErroModal('Escolha a sala.');
    // RF11: não deixa marcar na mesma sala e horário de outra banca
    if (precisaSala && buscarConflitoDeSala(bancas, Number(novaSala), dataHoraInicio, reagendando.duracaoMinutos, reagendando.id)) {
      return setErroModal('Já existe uma banca nessa sala nesse horário.');
    }
    await bancaService.atualizar(reagendando.id, {
      dataHoraInicio, salaId: precisaSala ? Number(novaSala) : null, status: 'REAGENDADA',
    });
    setMensagem('Banca reagendada. Confirme-a quando estiver tudo certo.');
    setReagendando(null);
    carregar();
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="mb-4">Agenda de bancas</h2>
      {mensagem && <Alert variant="success" onClose={() => setMensagem('')}>{mensagem}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      <Card>
        <div className="col-md-4">
          <Select label="Filtrar por status" name="filtro" value={filtro} onChange={setFiltro} options={STATUS} placeholder="Todos" />
        </div>
        <Table
          data={filtro ? bancas.filter((b) => b.status === filtro) : bancas}
          columns={[
            { titulo: 'Data/hora', render: (b) => formatarDataHora(b.dataHoraInicio) },
            { titulo: 'TCC', render: (b) => b.tcc?.titulo },
            { titulo: 'Local', render: (b) => (b.sala ? `${b.sala.nome} – ${b.sala.bloco}` : b.linkRemoto) },
            { titulo: 'Modalidade', render: (b) => b.modalidade },
            { titulo: 'Status', render: (b) => <Badge>{b.status}</Badge> },
            { titulo: 'Resultado', render: (b) => (b.resultado ? `${b.notaFinal} – ${b.resultado}` : '-') },
          ]}
          renderActions={(b) => (b.status === 'SOLICITADA' || b.status === 'CONFIRMADA' || b.status === 'REAGENDADA') && (
            <>
              {b.status !== 'CONFIRMADA' && (
                <Button size="sm" variant="success" onClick={() => mudarStatus(b, 'CONFIRMADA')}>Confirmar</Button>
              )}{' '}
              <Button size="sm" variant="outline-primary" onClick={() => abrirReagendamento(b)}>Reagendar</Button>{' '}
              <Button size="sm" variant="outline-danger" onClick={() => mudarStatus(b, 'CANCELADA')}>Cancelar</Button>
            </>
          )}
        />
      </Card>

      <Modal show={reagendando !== null} title="Reagendar banca" onClose={() => setReagendando(null)}>
        {erroModal && <Alert variant="danger">{erroModal}</Alert>}
        <Input label="Nova data e hora" name="novaData" type="datetime-local" value={novaData} onChange={setNovaData} />
        {reagendando?.modalidade !== 'REMOTA' && (
          <Select label="Sala" name="novaSala" value={novaSala} onChange={setNovaSala} placeholder="Selecione..."
            options={salas.map((s) => ({ value: String(s.id), label: `${s.nome} – ${s.bloco}` }))} />
        )}
        <Button onClick={reagendar}>Salvar</Button>
      </Modal>
    </>
  );
};
