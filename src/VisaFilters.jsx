import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';

export function VisaFilters({ visa, sector, onVisa, onSector, optional = false }) {
  return (
    <div className="grid">
      <label className="field">
        ¿Qué visado tienes?
        <select value={visa} onChange={event => onVisa(event.target.value)}>
          {optional && <option value="">Elige la subclase</option>}
          <option value="417">417 · Working Holiday</option>
          <option value="462">462 · Work and Holiday</option>
        </select>
      </label>
      {visa && <SectorFilter key={visa} visa={visa} sector={sector} onSector={onSector} optional={optional} />}
    </div>
  );
}

function SectorFilter({ visa, sector, onSector, optional }) {
  const request = useApi(`/api/visa/sectors?visa=${visa}`);
  return (
    <div>
      <label className="field">
        {optional ? 'Sector para la extensión' : 'Sector de trabajo'}
        <select value={sector} disabled={request.pending || request.error} onChange={event => onSector(event.target.value)}>
          {optional && <option value="">Elige el sector</option>}
          {request.data?.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
      </label>
      <ApiStatus request={request} action="cargar los sectores del visado" />
    </div>
  );
}
