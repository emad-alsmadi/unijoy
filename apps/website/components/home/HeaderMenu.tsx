import Link from "next/link";
import { links } from "@/constants/index";
import { usePathname } from "next/navigation";
import { useI18n } from "@/context/I18nContext";

const HeaderMenu = () => {
    const pathname = usePathname();
    const { t } = useI18n();
    return (
        <div className="hidden md:flex md:flex-row md:gap-3 md:text-base xl:gap-10 xl:text-xl lg:gap-6 lg:text-lg font-semibold items-center justify-center">
            {links.map(link =>

                <Link className={`relative group text-center text-primary hover:text-primary transition-colors ${pathname === link?.url && "text-primary"}`} key={link.id} href={link.url}>
                    {t(`links.${link.key}`, link.title)}
                    <span className={`absolute -bottom-0.5 left-1/2 w-0 h-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 transition-all duration-300 group-hover:w-1/2 group-hover:left-0 ${pathname === link?.url && "w-1/2"}`}></span>
                    <span className={`absolute -bottom-0.5 right-1/2 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-500 transition-all duration-300 group-hover:w-1/2 group-hover:right-0 ${pathname === link?.url && "w-1/2"}`}></span>
                </Link>
            )}
        </div>
    )
};

export default HeaderMenu;