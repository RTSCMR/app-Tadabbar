import { ReactNode, Ref } from 'react';
import { ScrollView, ScrollViewInstance, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { space, useTheme } from '@/theme';

interface Props {
  children: ReactNode;
  scroll?: boolean;
  gap?: number;
  footer?: ReactNode;
  style?: ViewStyle;
  edges?: ('top' | 'bottom')[];
  scrollRef?: Ref<ScrollViewInstance>;
}

export function Screen({ children, scroll = true, gap = 20, footer, style, edges = ['top'], scrollRef }: Props) {
  const t = useTheme();
  const body = [{ paddingHorizontal: space.page, paddingTop: 6, paddingBottom: 30, gap }, style];
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: t.bg }]}>
      {scroll ? (
        <ScrollView ref={scrollRef} contentContainerStyle={[body, { flexGrow: 1 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[body, { flex: 1 }]}>{children}</View>
      )}
      {footer ? <View style={{ paddingHorizontal: space.page, paddingBottom: 16, paddingTop: 8 }}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
