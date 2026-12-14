import { Form, Head } from '@inertiajs/react';
import {
    ArrowRight,
    Lock,
    Mail,
    Presentation,
    ShieldCheck,
    UserRound,
} from 'lucide-react';
import { useRef } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
/* @chisel-passkeys */
import PasskeyVerify from '@/components/passkey-verify';
/* @end-chisel-passkeys */

type Props = {
    status?: string;
    canResetPassword: boolean;
};

const demoAccounts = [
    {
        role: 'Admin',
        email: 'admin@edumanage.test',
        icon: ShieldCheck,
        hint: 'Full school access',
    },
    {
        role: 'Teacher',
        email: 'longsoeng@gmail.com',
        icon: Presentation,
        hint: 'Assigned classes',
    },
    {
        role: 'Student',
        email: 'chanbochheng4@gmail.com',
        icon: UserRound,
        hint: 'Grades & attendance',
    },
];

export default function Login({ status, canResetPassword }: Props) {
    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);

    const fillDemo = (email: string) => {
        if (emailRef.current) emailRef.current.value = email;
        if (passwordRef.current) {
            passwordRef.current.value = 'password';
            passwordRef.current.focus();
        }
    };

    return (
        <>
            <Head title="Log in" />

            {status && (
                <div className="mb-6 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    {status}
                </div>
            )}

            {/* @chisel-passkeys */}
            <PasskeyVerify />
            {/* @end-chisel-passkeys */}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email address</Label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        ref={emailRef}
                                        id="email"
                                        type="email"
                                        name="email"
                                        required
                                        autoFocus
                                        tabIndex={1}
                                        autoComplete="email"
                                        placeholder="you@western.edu.kh"
                                        className="h-11 pl-10"
                                    />
                                </div>
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center">
                                    <Label htmlFor="password">Password</Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="ml-auto text-xs font-medium text-primary no-underline hover:underline"
                                            tabIndex={5}
                                        >
                                            Forgot password?
                                        </TextLink>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <PasswordInput
                                        ref={passwordRef}
                                        id="password"
                                        name="password"
                                        required
                                        tabIndex={2}
                                        autoComplete="current-password"
                                        placeholder="••••••••"
                                        className="h-11 pl-10"
                                    />
                                </div>
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center gap-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label
                                    htmlFor="remember"
                                    className="font-normal text-muted-foreground"
                                >
                                    Keep me signed in
                                </Label>
                            </div>

                            <Button
                                type="submit"
                                size="lg"
                                className="mt-2 w-full"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing ? <Spinner /> : null}
                                Sign in
                                {!processing && (
                                    <ArrowRight className="size-4" />
                                )}
                            </Button>
                        </div>

                        <div className="relative py-1 text-center text-xs text-muted-foreground">
                            <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                            <span className="relative bg-background px-3">
                                Demo accounts · one click to fill
                            </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                            {demoAccounts.map((d) => (
                                <button
                                    key={d.role}
                                    type="button"
                                    onClick={() => fillDemo(d.email)}
                                    className="group rounded-xl border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                                >
                                    <span className="flex items-center gap-2">
                                        <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                            <d.icon className="size-4" />
                                        </span>
                                        <span className="text-sm font-semibold">
                                            {d.role}
                                        </span>
                                    </span>
                                    <span className="mt-2 block text-xs text-muted-foreground">
                                        {d.hint}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {}
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Welcome back 👋',
    description: 'Sign in to the Western University student portal.',
};
