import { router } from 'expo-router';
import { View } from 'react-native';
import { H1, Meta, PrimaryButton, Screen } from '@/components';

/** A link to a screen this phone does not have, most likely from a newer update. */
export default function NotFound() {
  return (
    <Screen edges={['top', 'bottom']} footer={<PrimaryButton label="ارجع للرئيسية" onPress={() => router.replace('/')} />}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 6 }}>
        <H1>هالصفحة مو عندك</H1>
        <Meta size={15}>يمكن الرابط يحتاج آخر تحديث. انتظر شوي، سكّر التطبيق وافتحه من جديد، وجرّب الرابط مرة ثانية.</Meta>
      </View>
    </Screen>
  );
}
