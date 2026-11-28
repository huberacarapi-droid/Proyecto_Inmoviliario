import { useMutation } from '@tanstack/react-query';
import { Camera, Crown, KeyRound, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Avatar, Badge, Button, Input, PageHeader } from '@/components/ui';
import { errorMessage, uploadFile } from '@/lib/api';
import { date, dateTime } from '@/lib/format';
import { AuthApi } from '@/lib/services';
import { useAuth } from '@/store/auth';

const ROLE_LABEL = { TENANT: 'Inquilino', OWNER: 'Propietario', ADMIN: 'Administrador' } as const;

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [pw, setPw] = useState({ current: '', next: '' });
  const fileRef = useRef<HTMLInputElement>(null);

  const save = useMutation({
    mutationFn: (body: Parameters<typeof AuthApi.updateProfile>[0]) => AuthApi.updateProfile(body),
    onSuccess: (u) => {
      setUser(u);
      toast.success('Perfil actualizado');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const changePw = useMutation({
    mutationFn: () => AuthApi.changePassword(pw.current, pw.next),
    onSuccess: () => {
      setPw({ current: '', next: '' });
      toast.success('Contraseña actualizada');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!user) return null;
  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <PageHeader title="Mi perfil" subtitle="Administra tus datos personales y seguridad" />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="card h-fit p-6 text-center">
          <div className="relative mx-auto w-fit">
            <Avatar name={user.fullName} url={user.avatarUrl} size={96} />
            <button onClick={() => fileRef.current?.click()} className="absolute bottom-0 right-0 grid h-9 w-9 place-items-center rounded-full bg-brand-500 text-white shadow" aria-label="Cambiar foto">
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const r = await uploadFile(f);
                  save.mutate({ avatarUrl: r.url });
                } catch (err) {
                  toast.error(errorMessage(err));
                }
              }}
            />
          </div>
          <p className="mt-4 text-lg font-bold">{user.fullName}</p>
          <p className="text-sm text-slate-500">{user.email}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            <Badge tone="navy">{ROLE_LABEL[user.role]}</Badge>
            {user.role === 'OWNER' && (user.isVerified ? <Badge tone="green" icon={ShieldCheck}>Verificado</Badge> : <Badge tone="amber">Sin verificar</Badge>)}
            {user.hasAdFreePass && <Badge tone="orange" icon={Crown}>Sin anuncios</Badge>}
          </div>
          <p className="mt-4 text-xs text-slate-400">Miembro desde {date(user.createdAt)}</p>
          {user.role === 'OWNER' && !user.isVerified && (
            <Link to="/owner/verificacion"><Button size="sm" block className="mt-4" icon={ShieldCheck}>Verificar identidad</Button></Link>
          )}
          {user.role === 'TENANT' && user.hasAdFreePass && <p className="mt-3 text-xs text-brand-600">Pase vigente hasta {dateTime(user.adFreeUntil)}</p>}
        </div>

        <div className="space-y-6">
          <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); save.mutate({ fullName, phone: phone || undefined }); }}>
            <h2 className="font-bold">Datos personales</h2>
            <Input label="Nombre completo" icon={User} value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Correo" icon={Mail} value={user.email} disabled />
              <Input label="Celular / WhatsApp" icon={Phone} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+591 7xxxxxxx" />
            </div>
            <div className="flex justify-end"><Button type="submit" loading={save.isPending}>Guardar cambios</Button></div>
          </form>

          <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); changePw.mutate(); }}>
            <h2 className="font-bold">Seguridad</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Contraseña actual" type="password" icon={KeyRound} value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              <Input label="Nueva contraseña" type="password" icon={KeyRound} hint="Mínimo 8 caracteres" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            </div>
            <div className="flex justify-end"><Button type="submit" variant="navy" disabled={!pw.current || pw.next.length < 8} loading={changePw.isPending}>Cambiar contraseña</Button></div>
          </form>
        </div>
      </div>
    </div>
  );
}
