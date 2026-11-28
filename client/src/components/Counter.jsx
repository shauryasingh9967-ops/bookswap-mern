import useCountUp from '../hooks/useCountUp';

// Animated number (counts up when mounted / when the value changes).
export default function Counter({ value, suffix = '', prefix = '' }) {
  const n = useCountUp(value);
  return <>{prefix}{n.toLocaleString('en-IN')}{suffix}</>;
}
