"use client";

import { useParams } from "next/navigation";
import { useLogout, useMenu } from "@refinedev/core";
import Link from "next/link";

export const Menu = () => {
  const { locale = "fr" } = useParams();
  const { mutate: logout } = useLogout();
  const { menuItems, selectedKey } = useMenu();
  const handleLogout = () => {
    logout({ redirectPath: `/${locale}/login` });
  };

  return (
    <nav className="menu">
      <ul>
        {menuItems.map((item) => (
          <li key={item.key}>
            <Link
              href={item.route ?? "/"}
              className={selectedKey === item.key ? "active" : ""}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <button onClick={handleLogout}>Logout</button>
    </nav>
  );
};
