import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { verifyPayment } from '../../src/api/payments';
import { getApiErrorMessage } from '../../src/api/client';
import { ErrorState, LoadingState } from '../../src/components/feedback';
import { PrimaryButton } from '../../src/components/controls';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { useCustomer } from '../../src/state/CustomerProvider';
import { spacing } from '../../src/constants/theme';

type PaymentCallbackParams = {
  reference?: string;
  trxref?: string;
};

export default function PaymentCallbackScreen() {
  const params = useLocalSearchParams<PaymentCallbackParams>();
  const { clearCart } = useCustomer();
  const handled = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const reference = params.reference || params.trxref;
  const missingReferenceError = reference
    ? null
    : 'Payment reference was missing. Your order is still available in Orders.';

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    if (!reference) {
      return;
    }
    const paymentReference = reference;

    async function completePayment() {
      try {
        const result = await verifyPayment(paymentReference);
        if (result.status !== 'success') {
          setError('Payment was not completed. Your order is still available in Orders.');
          return;
        }

        await clearCart();
        router.replace('/orders');
      } catch (paymentError) {
        setError(getApiErrorMessage(paymentError, 'We could not verify your payment.'));
      }
    }

    void completePayment();
  }, [clearCart, reference]);

  const displayedError = error || missingReferenceError;

  return (
    <ScreenContainer>
      <View style={styles.content}>
        {displayedError ? (
          <>
            <ErrorState message={displayedError} />
            <PrimaryButton onPress={() => router.replace('/orders')}>View orders</PrimaryButton>
          </>
        ) : (
          <LoadingState message="Verifying your payment..." />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
});
