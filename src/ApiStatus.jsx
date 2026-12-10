export function ApiStatus({ request, action, previous = Boolean(request.data) }) {
  if (request.error) {
    return (
      <div role="alert" className="notice">
        <p>No se pudo {action}. {previous && 'El último resultado está pendiente de actualizar.'}</p>
        <button type="button" onClick={request.retry}>Reintentar</button>
      </div>
    );
  }
  if (request.pending) {
    return <p role="status">{previous ? 'Actualizando el último resultado…' : 'Cargando…'}</p>;
  }
  return null;
}
