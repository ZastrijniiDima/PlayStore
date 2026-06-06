import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="mt-10 border-t border-[#66c0f4]/10 bg-[#0b141f]">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 text-sm text-[#8f98a0] md:grid-cols-4 lg:px-6">
        <div>
          <img src="/playstore-logo.svg" alt="PlayStore" className="h-14 w-48 object-contain object-left" />
          <p className="mt-3 leading-6">Magazin digital de jocuri PC, profiluri de jucatori si biblioteca permanenta.</p>
        </div>
        <div>
          <h4 className="font-bold uppercase text-[#c7d5e0]">Magazin</h4>
          <div className="mt-3 grid gap-2">
            <Link to="/catalog" className="hover:text-[#66c0f4]">Catalog</Link>
            <Link to="/catalog?discounted=true" className="hover:text-[#66c0f4]">Reduceri</Link>
            <Link to="/catalog?sort=popular" className="hover:text-[#66c0f4]">Populare</Link>
          </div>
        </div>
        <div>
          <h4 className="font-bold uppercase text-[#c7d5e0]">Comunitate</h4>
          <div className="mt-3 grid gap-2">
            <Link to="/profile" className="hover:text-[#66c0f4]">Profil</Link>
            <Link to="/profile#library" className="hover:text-[#66c0f4]">Biblioteca</Link>
            <Link to="/profile#wishlist" className="hover:text-[#66c0f4]">Favorite</Link>
          </div>
        </div>
        <div id="support">
          <h4 className="font-bold uppercase text-[#c7d5e0]">Suport</h4>
          <div className="mt-3 grid gap-2">
            <a href="mailto:support@playstore.md" className="hover:text-[#66c0f4]">support@playstore.md</a>
            <span>Licente digitale livrate instant</span>
            <span>© {new Date().getFullYear()} PlayStore Moldova</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
