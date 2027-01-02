import { redirect } from 'next/navigation';

// Demo pública y temporal: no requiere validación de Telegram.
// El prototipo no guarda conversaciones ni datos en el servidor.
export default function Home() {
  redirect('/afinidad-nocturna-demo/index.html');
}
