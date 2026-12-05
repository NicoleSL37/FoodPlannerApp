import { useWindowDimensions } from 'react-native';

export default function useColumns() {
    const { width } = useWindowDimensions();
    if (width < 700) return 1;
    return Math.max(1, Math.min(4, Math.floor(width / 320)));
}
