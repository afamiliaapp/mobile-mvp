import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Alert,
} from 'react-native';
import React, { useContext, useEffect, useRef, useState } from 'react';
import AppContainer from '../components/AppContainer';
import SubscriptionPlanBar from '../components/SubscriptionPlanBar';
import BackButton from '../components/BackButton';
import ThemedText from '../components/ThemedText';
import { PaystackProvider, usePaystack } from 'react-native-paystack-webview';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';
import { fromServerTime } from '../utils/dates';
import { showSaveError } from '../utils/showSaveError';

/** Opens the payment page as soon as it is shown. */
const StartPayment = ({ email, amount, onSuccess, onCancel }) => {
  const { popup } = usePaystack();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    popup.checkout({
      email,
      amount,
      reference: `afamilia-${Date.now()}`,
      onSuccess,
      onCancel,
      onError: onCancel,
    });
  }, [popup, email, amount, onSuccess, onCancel]);

  return null;
};

export default function Subscription() {
  const auth = useContext(AuthContext);
  const userEmail = auth?.profile?.email || 'user@email.com';
  const [billingType, setBillingType] = useState('monthly');
  const [selectedPlan, setSelectedPlan] = useState('free');

  // ✅ Paystack states
  const [showPaystack, setShowPaystack] = useState(false);
  const [amount, setAmount] = useState(0);
  const [plan, setPlan] = useState<domainService.CurrentPlan | null>(null);

  useEffect(() => {
    domainService
      .getCurrentPlan()
      .then(setPlan)
      .catch(err => showSaveError('Plan Not Loaded', err));
  }, []);

  const isPremium = !!plan && plan.plan_type !== 'free';
  // Paid plans are offered only when they can be paid for.
  const canPay = !!plan?.paystack_public_key;

  const handlePaid = async (res: any) => {
    setShowPaystack(false);
    try {
      await domainService.verifySubscription({ reference: res.reference });
      setPlan(await domainService.getCurrentPlan());
      Alert.alert('Subscription Active', 'Your payment has been verified.');
    } catch (err) {
      showSaveError('Verification Failed', err);
    }
  };

  const plans = {
    monthly: [
      {
        id: 'free',
        title: 'Free (Monthly)',
        features: ['Chores & Points', 'Memories (50 uploads / month)'],
        price: 'Free Forever',
      },
      {
        id: 'paid',
        title: 'Premium (Pro)',
        features: [
          'Unlimited Memories Storage',
          'Unlimited Groups',
          'Advanced Rewards & Badges',
          'Priority Support',
          'AI-powered Insights (coming soon)',
        ],
        price: '₦2,500 / month',
      },
    ],
    yearly: [
      {
        id: 'paid',
        title: 'Premium (Yearly)',
        features: ['Unlimited uploads', 'Priority support'],
        price: '₦25,000 / year',
      },
    ],
  };

  // ✅ Handle Subscribe
  const handleSubscribe = plan => {
    if (plan.price === 'Free Forever') return;

    const priceMap = {
      // In naira: the payment package turns this into kobo
      '₦2,500 / month': 2500,
      '₦25,000 / year': 25000,
    };

    setAmount(priceMap[plan.price]);
    setShowPaystack(true);
  };

  return (
    <AppContainer>
      <View style={styles.container}>
        <SubscriptionPlanBar />
        <BackButton />

        <View style={styles.cardbox}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Current Plan */}
            <ThemedText variant="title" style={styles.sectionTitle}>
              Current Plan
            </ThemedText>

            <View style={styles.activePlanBox}>
              <View style={styles.activePlanBox2}>
                <Text style={styles.activePlanText}>
                  {isPremium && plan.expires_at
                    ? `Premium until ${fromServerTime(
                        plan.expires_at,
                      ).toLocaleDateString([], {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}`
                    : 'Free plan'}
                </Text>
                <Text style={styles.activePlanText}>
                  {isPremium
                    ? 'Enjoy unlimited family features and priority support.'
                    : 'Chores, calendar, chat and memories for your family.'}
                </Text>
              </View>

              <View style={styles.activeBadge}>
                <Text style={{ fontSize: 14 }}>Active</Text>
              </View>

              <Image
                style={styles.circleImg}
                source={require('../assets/Circle 5.png')}
              />
            </View>

            {/* Billing Toggle */}
            <View style={canPay ? styles.billingSwitch : undefined}>
              {(canPay ? ['monthly', 'yearly'] : []).map(type => (
                <Pressable
                  key={type}
                  style={[
                    styles.billingButton,
                    billingType === type && styles.activeBilling,
                  ]}
                  onPress={() => {
                    setBillingType(type);
                    setSelectedPlan(plans[type][0].id);
                  }}
                >
                  <ThemedText
                    style={[
                      styles.billingText,
                      billingType === type && styles.activeBillingText,
                    ]}
                  >
                    {type === 'monthly' ? 'Monthly' : 'Yearly'}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <ThemedText style={styles.availableText}>
              Available Plans
            </ThemedText>

            {/* Plans */}
            {plans[billingType]
              .filter(item => canPay || item.id === 'free')
              .map(item => (
              <PlanCard
                key={item.id}
                plan={item}
                isPremium={isPremium}
                selected={selectedPlan === item.id}
                onSelect={() => setSelectedPlan(item.id)}
                onSubscribe={() => handleSubscribe(item)}
              />
            ))}
          </ScrollView>
        </View>
      </View>

      {/* ✅ PAYSTACK MODAL */}
      {showPaystack && !!plan?.paystack_public_key && (
        <PaystackProvider publicKey={plan.paystack_public_key} currency="NGN">
          <StartPayment
            email={userEmail}
            amount={amount}
            onCancel={() => setShowPaystack(false)}
            onSuccess={handlePaid}
          />
        </PaystackProvider>
      )}
    </AppContainer>
  );
}

const PlanCard = ({ plan, isPremium, selected, onSelect, onSubscribe }) => {
  return (
    <Pressable
      style={[styles.planCard, selected && styles.activePlanBorder]}
      onPress={onSelect}
    >
      <View style={styles.planHeader}>
        <View style={{ flex: 1 }}>
          <ThemedText style={styles.planTitle}>{plan.title}</ThemedText>

          {plan.features.map((feature, index) => (
            <ThemedText key={index} style={styles.planFeature}>
              {feature}
            </ThemedText>
          ))}

          <ThemedText style={styles.priceText}>{plan.price}</ThemedText>
        </View>

        <View style={styles.radioOuter}>
          {selected && <View style={styles.radioInner} />}
        </View>
      </View>

      {selected && (
        <Pressable
          style={styles.subscribeBox}
          onPress={() => {
            if (plan.price !== 'Free Forever') {
              onSubscribe();
            }
          }}
        >
          <ThemedText>
            {plan.price !== 'Free Forever'
              ? isPremium
                ? 'Renew'
                : 'Subscribe'
              : isPremium
              ? 'Free Plan'
              : 'Current Plan'}
          </ThemedText>
        </Pressable>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 0,
    paddingHorizontal: 20,
    paddingTop: 10,

    height: '100%',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 25,
  },
  activePlanBox: {
    backgroundColor: '#2C247A',
    borderRadius: 10,
    marginTop: 20,
    padding: 16,
    position: 'relative',
    flexDirection: 'row',
    height: 118,
    justifyContent: 'space-between',
  },
  activePlanBox2: {
    width: '70%',
  },
  activePlanText: {
    color: '#fff',
    fontSize: 12,
    lineHeight: 20,
  },
  activeBadge: {
    backgroundColor: '#F2F8F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  circleImg: {
    position: 'absolute',
    right: 10,
    top: 10,
  },
  billingSwitch: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E2E8F9',
    borderRadius: 6,
    marginTop: 30,
    overflow: 'hidden',
  },
  billingButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  billingText: {
    fontSize: 14,
  },
  activeBilling: {
    backgroundColor: '#2C247A',
  },
  activeBillingText: {
    color: '#fff',
    fontWeight: '600',
  },
  availableText: {
    marginVertical: 20,
  },
  planCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F9',
    padding: 16,
    marginBottom: 20,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  planTitle: {
    fontSize: 14,
    marginBottom: 6,
  },
  planFeature: {
    fontSize: 13,
    marginBottom: 4,
  },
  priceText: {
    marginTop: 10,
    fontWeight: '600',
  },
  subscribeBox: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F9',
    alignItems: 'center',
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#007AFF',
  },
  activePlanBorder: {
    borderColor: '#007AFF',
  },
  cardbox: {
    height: '90%',
    flexShrink: 1,
    paddingBottom: 20,
  },
});
