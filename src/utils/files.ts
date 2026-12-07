export const MAX_FILE_BYTES = 100_000
export async function readJavaScriptFile(file: File): Promise<string> {
  if (!/\.js$/i.test(file.name))
    throw new Error('Selecione um arquivo com extensão .js.')
  if (file.size > MAX_FILE_BYTES)
    throw new Error(
      'Arquivo acima do limite de 100 KB. O conteúdo não foi importado.',
    )
  return file.text()
}
