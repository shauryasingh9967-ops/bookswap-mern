import { Link } from 'react-router-dom';
import { EmptyIllustration } from '../components/States';

export default function NotFound() {
  return (
    <div className="notfound container">
      <div>
        <EmptyIllustration />
        <h1>Page not found</h1>
        <p>This address does not match any page on BookSwap. It may have moved, or the link is mistyped.</p>
        <div className="row"><Link to="/" className="btn btn-primary">Go to home</Link><Link to="/browse" className="btn btn-ghost">Browse books</Link></div>
      </div>
    </div>
  );
}
