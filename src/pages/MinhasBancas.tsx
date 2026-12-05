import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { usuarioService } from '../services/usuarioService';
import { professorService } from '../services/professorService';
import { membroBancaService } from '../services/membroBancaService';
import { tccService } from '../services/tccService';
import { formatarDataHora } from '../models/Formatacao';
import type { MembroBanca } from '../models/MembroBanca';
import type { Tcc } from '../models/Tcc';

// Bancas de que o professor participa
export const MinhasBancas = () => {
  const usuario = usuarioService.usuarioLogado()!;
  const navigate = useNavigate();
  const [participacoes, setParticipacoes] = useState<MembroBanca[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = async () => {
    try {
      const [professor] = await professorService.listar(`?usuarioId=${usuario.id}`);
      if (!professor) return;
      setParticipacoes(await membroBancaService.listar(`?professorId=${professor.id}&_expand=banca`));
      setTccs(await tccService.listar());
    } catch {
      setErro('Erro ao carregar. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="mb-4">Minhas bancas</h2>
      {erro && <Alert variant="danger">{erro}</Alert>}
      <Card>
        <Table
          data={participacoes}
          columns={[
            { titulo: 'Data', render: (m) => formatarDataHora(m.banca?.dataHoraInicio ?? '') },
            { titulo: 'TCC', render: (m) => tccs.find((t) => t.id === m.banca?.tccId)?.titulo },
            { titulo: 'Papel', render: (m) => m.papel },
            { titulo: 'Status', render: (m) => <Badge>{m.banca?.status ?? ''}</Badge> },
          ]}
          renderActions={(m) => (
            <Button size="sm" variant="outline-primary" onClick={() => navigate(`/professor/bancas/${m.bancaId}`)}>
              {m.banca?.status === 'CONFIRMADA' && m.papel !== 'SUPLENTE' ? 'Avaliar' : 'Ver'}
            </Button>
          )}
        />
      </Card>
    </>
  );
};
