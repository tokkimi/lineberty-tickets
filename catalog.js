// Set these two public values when the dedicated Supabase project is provisioned.
const catalogConnection = { url: 'https://gzqtyostdacrfmhkapje.supabase.co', key: 'sb_publishable_aRldqb5xj4jf3p7uhI6NIg_y5LOzsiX' };
async function catalogRequest(path, options = {}, token = catalogConnection.key) {
  if (!catalogConnection.url) throw new Error('La connexion au catalogue reste à configurer.');
  const response = await fetch(catalogConnection.url + path, {
    ...options, headers: {apikey: catalogConnection.key, Authorization: 'Bearer ' + token,
      'Content-Type':'application/json', ...options.headers}
  });
  if (!response.ok) throw new Error('Accès refusé ou connexion indisponible.');
  return response.status === 204 ? null : response.json();
}
