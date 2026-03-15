import { ReactNode } from 'react';
import Link from 'next/link';
import { I18N_LANGUAGES, Language } from '@/i18n/config';
import {
  BetweenHorizontalStart,
  Coffee,
  CreditCard,
  FileText,
  Globe,
  Moon,
  Settings,
  Shield,
  User,
  UserCircle,
  Users,
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { useAuthContext } from '@/src/context/auth-context';
import { useTheme } from 'next-themes';
import { useLanguage } from '@/providers/i18n-provider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

export function UserDropdownMenu({ trigger }: { trigger: ReactNode }) {
  const { user, auth, userProfile } = useAuthContext();
  const { changeLanguage, language } = useLanguage();
  const { theme, setTheme } = useTheme();

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const handleLanguage = (lang: Language) => {
    changeLanguage(lang.code);
  };

  const handleThemeToggle = (checked: boolean) => {
    setTheme(checked ? 'dark' : 'light');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" side="bottom" align="end">
        {/* Header */}
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground">
                {getInitials(userProfile?.name || user?.displayName || user?.email)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {userProfile?.name || user?.displayName || user?.email || ''}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {user?.email || ''}
              </p>
            </div>
          </div>
          <Badge variant="primary" appearance="light" size="sm" className="mt-2">
            Pro
          </Badge>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {/* Menu Items */}
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link
              href="/public-profile/profiles/default"
              className="flex items-center gap-2"
            >
              <UserCircle className="h-4 w-4" />
              Public Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link
              href="/account/home/user-profile"
              className="flex items-center gap-2"
            >
              <User className="h-4 w-4" />
              My Profile
            </Link>
          </DropdownMenuItem>

          {/* My Account Submenu */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              My Account
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-48">
              <DropdownMenuItem asChild>
                <Link
                  href="/account/home/get-started"
                  className="flex items-center gap-2"
                >
                  <Coffee className="h-4 w-4" />
                  Get Started
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/account/home/user-profile"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  My Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/account/billing/basic"
                  className="flex items-center gap-2"
                >
                  <CreditCard className="h-4 w-4" />
                  Billing
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/account/security/overview"
                  className="flex items-center gap-2"
                >
                  <Shield className="h-4 w-4" />
                  Security
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/account/members/teams"
                  className="flex items-center gap-2"
                >
                  <Users className="h-4 w-4" />
                  Members & Roles
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/account/integrations"
                  className="flex items-center gap-2"
                >
                  <BetweenHorizontalStart className="h-4 w-4" />
                  Integrations
                </Link>
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuItem asChild>
            <Link
              href="https://devs.keenthemes.com"
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Dev Forum
            </Link>
          </DropdownMenuItem>

          {/* Language Submenu with Radio Group */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="flex items-center gap-2 [&_[data-slot=dropdown-menu-sub-trigger-indicator]]:hidden hover:[&_[data-slot=badge]]:border-input data-[state=open]:[&_[data-slot=badge]]:border-input">
              <Globe className="h-4 w-4" />
              <span className="flex items-center justify-between gap-2 grow relative">
                Language
                <Badge
                  variant="outline"
                  className="absolute end-0 top-1/2 -translate-y-1/2"
                >
                {language.name}
                <img
                  src={language.flag}
                  className="w-3.5 h-3.5 rounded-full"
                  alt={language.name}
                />
              </Badge>
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            <DropdownMenuRadioGroup
              value={language.code}
              onValueChange={(value) => {
                const selectedLang = I18N_LANGUAGES.find(
                  (lang) => lang.code === value,
                );
                if (selectedLang) handleLanguage(selectedLang);
              }}
            >
              {I18N_LANGUAGES.map((item) => (
                <DropdownMenuRadioItem
                  key={item.code}
                  value={item.code}
                  className="flex items-center gap-2"
                >
                  <img
                    src={item.flag}
                    className="w-4 h-4 rounded-full"
                    alt={item.name}
                  />
                  <span>{item.name}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {/* Footer */}
        <DropdownMenuItem
          className="flex items-center gap-2"
          onSelect={(event) => event.preventDefault()}
        >
          <Moon className="h-4 w-4" />
          <div className="flex items-center gap-2 justify-between grow">
            <Label htmlFor="dark-mode-switch" className="cursor-pointer">
              Dark Mode
            </Label>
            <Switch
              id="dark-mode-switch"
              size="sm"
              checked={theme === 'dark'}
              onCheckedChange={handleThemeToggle}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </DropdownMenuItem>
        <div className="p-2 mt-1">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => auth && signOut(auth)}
          >
            Logout
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
