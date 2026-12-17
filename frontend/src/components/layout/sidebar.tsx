"use client";

import Image from "next/image";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Users,
  FileText,
  PieChart,
  LogOut,
  Milk,
  Dna,
  BarChart3,
  Truck,
  ClipboardList,
} from "lucide-react";
import { getUserRoleFromToken, clearAuthToken } from "@/utils/auth";
import { debounce } from "@/utils/debounce";
import { BREAKPOINTS, ICON_SIZES, LOGO_SIZES, TIMING } from "@/constants/ui";
import AppVersionBadge from "@/components/global/AppVersionBadge";

export default function Sidebar() {
  const [isMobile, setIsMobile] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userPermRole, setUserPermRole] = useState<
    "ADMIN" | "VAQUEIRO" | "VISUALIZADOR" | null
  >(null);
  const [pathname, setPathname] = useState("");
  const [mounted, setMounted] = useState(false);

  const debouncedCheckScreenSize = useMemo(
    () =>
      debounce(() => {
        setIsMobile(window.innerWidth < BREAKPOINTS.MOBILE);
      }, TIMING.DEBOUNCE_SHORT),
    [],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- window/token so existem no client, roda 1x no mount
    setMounted(true);
    setPathname(window.location.pathname);

    const permRole = getUserRoleFromToken();
    setUserPermRole(permRole);

    debouncedCheckScreenSize();
    window.addEventListener("resize", debouncedCheckScreenSize);

    return () => window.removeEventListener("resize", debouncedCheckScreenSize);
  }, [debouncedCheckScreenSize]);

  const toggleMenu = () => setMenuOpen(!menuOpen);

  const handleLogout = () => {
    clearAuthToken();
    window.location.href = "/login";
  };

  // Visualizador ve o painel do admin (somente leitura), menos Funcionarios.
  const isViewer = userPermRole === "VISUALIZADOR";
  const isAdmin = userPermRole === "ADMIN" || isViewer;

  // Identidade visual: Admin usa tom slate escuro, Vaqueiro mantem o verde institucional
  const sidebarBg = isAdmin ? "bg-admin-background" : "bg-green-background";

  /**
   * Menu do usuário logado.
   * Vaqueiro tem acesso restrito: Início, Dados diários, Meus Animais.
   * Raças, Tipos de Animal, Funcionários e Relatórios são exclusivos do ADMIN.
   */
  const allMenuItems = [
    {
      name: "Início",
      link: "/dashboardUser",
      icon: <PieChart size={ICON_SIZES.SM} />,
      adminOnly: false,
    },
    {
      name: "Dados diários",
      link: "/dailyForm",
      icon: <Milk size={ICON_SIZES.SM} />,
      adminOnly: false,
    },
    {
      name: "Coletas registradas",
      link: "/dashboardUser/history",
      icon: <ClipboardList size={ICON_SIZES.SM} />,
      adminOnly: true,
    },
    {
      name: "Meus Animais",
      link: "/manageMyAnimals",
      icon: <FileText size={ICON_SIZES.SM} />,
      adminOnly: false,
    },
    {
      name: "Raças",
      link: "/dashboardUser/breeds",
      icon: <Dna size={ICON_SIZES.SM} />,
      adminOnly: true,
    },
    {
      name: "Tipos de Animal",
      link: "/dashboardUser/animalSpecies",
      icon: <Dna size={ICON_SIZES.SM} />,
      adminOnly: true,
    },
    {
      name: "Destinos",
      link: "/dashboardUser/destinations",
      icon: <Truck size={ICON_SIZES.SM} />,
      adminOnly: true,
    },
    {
      name: "Funcionários",
      link: "/manageUsers",
      icon: <Users size={ICON_SIZES.SM} />,
      adminOnly: true,
    },
    {
      name: "Relatórios",
      link: "/dashboardUser/reports",
      icon: <BarChart3 size={ICON_SIZES.SM} />,
      adminOnly: true,
    },
  ];

  // Escondidos do visualizador: telas que so servem para alterar dados.
  const hiddenForViewer = ["/manageUsers", "/dailyForm"];
  const menuItems = allMenuItems.filter(
    (item) =>
      (!item.adminOnly || isAdmin) &&
      !(isViewer && hiddenForViewer.includes(item.link)),
  );

  if (!mounted) return <div className="w-64" />;

  return (
    <div>
      {isMobile ? (
        <div className="relative">
          {/* Barra superior mobile */}
          <div
            className={`fixed top-0 left-0 right-0 ${sidebarBg} p-4 flex justify-between items-center z-40 shadow-md`}
          >
            <button onClick={toggleMenu} className="text-white">
              {menuOpen ? (
                <X size={ICON_SIZES.MD} />
              ) : (
                <Menu size={ICON_SIZES.MD} />
              )}
            </button>
            <h2 className="text-white font-bold text-lg">QuaLact</h2>
          </div>

          {/* Gaveta lateral mobile */}
          <div
            className={`fixed top-0 left-0 h-screen w-64 ${sidebarBg} shadow-lg p-4 transition-transform duration-300 z-50 ${
              menuOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <button
              onClick={toggleMenu}
              className="absolute top-4 right-4 text-white"
            >
              <X size={ICON_SIZES.MD} />
            </button>

            <div className="flex items-center gap-2 p-4">
              <Image
                src="/logo_icon.svg"
                alt="Logo"
                className="w-10 h-10"
                width={LOGO_SIZES.MD}
                height={LOGO_SIZES.MD}
              />
              <div>
                <h2 className="text-white font-bold text-lg leading-tight">
                  QuaLact
                </h2>
                {isAdmin && (
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-200">
                    Administrador
                  </span>
                )}
              </div>
            </div>

            <nav className="mt-6 space-y-4">
              {menuItems.map((item) => (
                <Link
                  key={item.link}
                  href={item.link}
                  className={`flex items-center gap-2 p-3 rounded-lg transition-colors duration-200 ${
                    pathname === item.link
                      ? "text-gray-900 bg-white"
                      : "text-white hover:bg-gray-200 hover:text-gray-900"
                  }`}
                >
                  {item.icon}
                  {item.name}
                </Link>
              ))}
            </nav>

            <div className="absolute bottom-4 left-4 space-y-1">
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-white p-3 rounded-lg hover:bg-red-600"
              >
                <LogOut size={ICON_SIZES.SM} />
                Sair
              </button>
              <p className="text-[10px] text-white/60 px-3">
                <AppVersionBadge />
              </p>
            </div>
          </div>
        </div>
      ) : (
        <aside
          className={`h-screen w-64 ${sidebarBg} shadow-lg p-4 flex flex-col justify-between`}
        >
          <div>
            <div className="flex items-center gap-2 p-4">
              <Image
                src="/logo_icon.svg"
                alt="Logo"
                className="w-10 h-10"
                width={LOGO_SIZES.MD}
                height={LOGO_SIZES.MD}
              />
              <div>
                <h2 className="text-white font-bold text-lg leading-tight">
                  QuaLact
                </h2>
                {isAdmin && (
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-200">
                    Administrador
                  </span>
                )}
              </div>
            </div>

            <nav className="mt-6 space-y-4">
              {menuItems.map((item) => (
                <Link
                  key={item.link}
                  href={item.link}
                  className={`flex items-center gap-2 p-3 rounded-lg transition-colors duration-200 ${
                    pathname === item.link
                      ? "text-gray-900 bg-white"
                      : "text-white hover:bg-gray-200 hover:text-gray-900"
                  }`}
                >
                  {item.icon}
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>

          <div className="p-4 space-y-1">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-white p-3 rounded-lg hover:bg-red-600 hover:text-white w-full transition-colors duration-200"
            >
              <LogOut size={ICON_SIZES.SM} />
              Sair
            </button>
            <p className="text-[10px] text-white/60 px-3">
              <AppVersionBadge />
            </p>
          </div>
        </aside>
      )}
    </div>
  );
}
