export function FormFooter({ error, saving, label }: { error?: string; saving: boolean; label: string }) {
  return (
    <div className="form-footer">
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="primary" disabled={saving}>
        {saving ? 'Сохраняем…' : label}
      </button>
    </div>
  );
}
