import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Text, View, Pressable } from 'react-native';
import { ThemeProvider, useTheme } from '../../src/theme/ThemeContext';
import { RouteStopCard } from '../../src/components/RouteStopCard';
import { RouteBadge } from '../../src/components/RouteBadge';
import { NumericKeypad } from '../../src/components/NumericKeypad';
import { darkTheme } from '../../src/theme/theme';
import { AvatarTag } from '../../src/components/AvatarTag';
import { ConfirmModal } from '../../src/components/ConfirmModal';
import { ExpenseSplitPreview } from '../../src/components/ExpenseSplitPreview';
import { LanguageSelector } from '../../src/components/LanguageSelector';
import { formatMinor } from '../../src/domain/currencies';
import { TabIcon, TAB_ICON_NAMES } from '../../src/components/TabIcons';
import { computeSplit } from '../../src/domain/split';

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

describe('RouteStopCard', () => {
  it('renders stop card with colored pin and content', () => {
    const { getByText, getByTestId } = renderWithTheme(
      <RouteStopCard testID="stop" pinColor="#9A5B13">
        <Text>Pousada</Text>
      </RouteStopCard>,
    );
    expect(getByTestId('stop')).toBeTruthy();
    expect(getByTestId('route-stop-pin')).toBeTruthy();
    expect(getByText('Pousada')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByRole } = renderWithTheme(
      <RouteStopCard pinColor="#059669" onPress={onPress} accessibilityLabel="Open stop">
        <Text>Boat tour</Text>
      </RouteStopCard>,
    );
    fireEvent.press(getByRole('button', { name: 'Open stop' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('RouteBadge', () => {
  it('renders receive badge with arrow and uppercase label', () => {
    const { getByText } = renderWithTheme(<RouteBadge label="recebe" tone="receive" />);
    expect(getByText('↙ RECEBE')).toBeTruthy();
  });

  it('renders owe badge with arrow and uppercase label', () => {
    const { getByText } = renderWithTheme(<RouteBadge label="deve" tone="owe" />);
    expect(getByText('↗ DEVE')).toBeTruthy();
  });

  it('renders settled badge with checkmark', () => {
    const { getByText } = renderWithTheme(<RouteBadge label="quite" tone="settled" />);
    expect(getByText('✓ QUITE')).toBeTruthy();
  });
});

describe('NumericKeypad', () => {
  it('fires digit, decimal, and backspace callbacks', () => {
    const onDigit = jest.fn();
    const onDecimal = jest.fn();
    const onBackspace = jest.fn();
    const { getByLabelText } = renderWithTheme(
      <NumericKeypad
        decimalSeparator=","
        allowDecimal
        onDigit={onDigit}
        onDecimal={onDecimal}
        onBackspace={onBackspace}
        backspaceLabel="Delete digit"
      />,
    );
    fireEvent.press(getByLabelText('2'));
    fireEvent.press(getByLabelText('5'));
    fireEvent.press(getByLabelText(','));
    fireEvent.press(getByLabelText('Delete digit'));
    expect(onDigit).toHaveBeenCalledWith('2');
    expect(onDigit).toHaveBeenCalledWith('5');
    expect(onDecimal).toHaveBeenCalledTimes(1);
    expect(onBackspace).toHaveBeenCalledTimes(1);
  });
});

describe('AvatarTag', () => {
  it('renders initials and name', () => {
    const { getByText } = renderWithTheme(
      <AvatarTag name="Ana Beatriz" color="#9A5B13" showName />,
    );
    expect(getByText('AB')).toBeTruthy();
    expect(getByText('Ana Beatriz')).toBeTruthy();
  });

  it('renders single-name initials', () => {
    const { getByText } = renderWithTheme(<AvatarTag name="Zoe" color="#0284C7" />);
    expect(getByText('ZO')).toBeTruthy();
  });
});

describe('ConfirmModal', () => {
  it('calls confirm and cancel actions', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const { getByLabelText } = renderWithTheme(
      <ConfirmModal
        visible
        title="Delete expense"
        message="This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={onConfirm}
        onCancel={onCancel}
        destructive
      />,
    );
    fireEvent.press(getByLabelText('Cancel'));
    fireEvent.press(getByLabelText('Delete'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('ExpenseSplitPreview', () => {
  it('renders preview lines and total amounts', () => {
    const { getByText, getAllByText } = renderWithTheme(
      <ExpenseSplitPreview
        title="Split preview"
        lines={[
          { name: 'Alice', amount: '$10.00', color: '#9A5B13' },
          { name: 'Bob', amount: '$10.00', color: '#0284C7' },
        ]}
        emptyLabel="None"
      />,
    );
    expect(getByText('Split preview')).toBeTruthy();
    expect(getByText('Alice')).toBeTruthy();
    expect(getByText('Bob')).toBeTruthy();
    expect(getAllByText('$10.00')).toHaveLength(2);
  });

  it('renders empty state', () => {
    const { getByText } = renderWithTheme(
      <ExpenseSplitPreview title="Split preview" lines={[]} emptyLabel="None" />,
    );
    expect(getByText('None')).toBeTruthy();
  });

  it('renders error state', () => {
    const { getByText } = renderWithTheme(
      <ExpenseSplitPreview title="Split preview" lines={[]} emptyLabel="None" error="Bad split" />,
    );
    expect(getByText('Bad split')).toBeTruthy();
  });
});

describe('LanguageSelector', () => {
  it('shows languages and reports selection', () => {
    const onChange = jest.fn();
    const { getByLabelText } = renderWithTheme(
      <LanguageSelector value="en" onChange={onChange} label="Language" />,
    );
    const pt = getByLabelText('PT-BR Português (Brasil)');
    fireEvent.press(pt);
    expect(onChange).toHaveBeenCalledWith('pt-BR');
    expect(getByLabelText('EN English').props.accessibilityState).toMatchObject({ selected: true });
  });
});

describe('Balance row composition', () => {
  it('shows avatar, route badge and formatted amount', () => {
    const { getByText } = renderWithTheme(
      <View>
        <AvatarTag name="Maria Silva" color="#D97706" showName />
        <RouteBadge label="deve" tone="owe" />
        <Text>{formatMinor(-1250, 'USD', 'en-US')}</Text>
      </View>,
    );
    expect(getByText('MS')).toBeTruthy();
    expect(getByText('Maria Silva')).toBeTruthy();
    expect(getByText('↗ DEVE')).toBeTruthy();
    expect(getByText(formatMinor(-1250, 'USD', 'en-US'))).toBeTruthy();
  });
});

function ExpenseFormHarness() {
  const [amount, setAmount] = React.useState('30.00');
  const [mode, setMode] = React.useState<'equal' | 'parts'>('equal');
  const members = [
    { id: 'a', name: 'Alice' },
    { id: 'b', name: 'Bob' },
    { id: 'c', name: 'Cara' },
  ];
  const amountMinor = 3000;
  const shares =
    mode === 'parts'
      ? [
          { memberId: 'a', value: 2 },
          { memberId: 'b', value: 1 },
          { memberId: 'c', value: 1 },
        ]
      : members.map((m) => ({ memberId: m.id }));
  const result = computeSplit(
    amountMinor,
    members.map((m) => m.id),
    mode,
    shares,
    members.map((m) => m.id),
  );
  return (
    <View>
      <Text testID="mode">{mode}</Text>
      <Text testID="amount">{amount}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Set parts"
        onPress={() => setMode('parts')}
      >
        <Text>parts</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Set amount"
        onPress={() => setAmount('30.00')}
      >
        <Text>noop</Text>
      </Pressable>
      <ExpenseSplitPreview
        title="Split preview"
        lines={members.map((m) => ({
          name: m.name,
          amount: formatMinor(result.perMember[m.id], 'USD', 'en-US'),
        }))}
        emptyLabel="None"
      />
    </View>
  );
}

describe('Expense form preview', () => {
  it('updates preview when split mode changes', () => {
    const { getByLabelText, getAllByText, getByText, queryAllByText } = renderWithTheme(
      <ExpenseFormHarness />,
    );
    const equal = formatMinor(1000, 'USD', 'en-US');
    expect(getAllByText(equal).length).toBeGreaterThan(0);
    fireEvent.press(getByLabelText('Set parts'));
    expect(getByText(formatMinor(1500, 'USD', 'en-US'))).toBeTruthy();
    expect(getAllByText(formatMinor(750, 'USD', 'en-US')).length).toBeGreaterThan(0);
    expect(queryAllByText(equal)).toHaveLength(0);
  });
});

describe('TabIcon', () => {
  it('renders 5 distinct icons with unique testIDs', () => {
    const { getByTestId } = renderWithTheme(
      <View>
        {TAB_ICON_NAMES.map((name) => (
          <TabIcon key={name} name={name} color="#9A5B13" />
        ))}
      </View>,
    );
    const ids = TAB_ICON_NAMES.map((name) => `tab-icon-${name}`);
    const nodes = ids.map((id) => getByTestId(id));
    expect(nodes).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
    const unique = new Set(nodes.map((n) => n.props.testID));
    expect(unique.size).toBe(5);
  });
});

function DarkStopCard() {
  const { setPreference } = useTheme();
  React.useEffect(() => {
    setPreference('dark');
  }, [setPreference]);
  return (
    <RouteStopCard testID="stop" pinColor="#A78BFA">
      <Text>Body</Text>
    </RouteStopCard>
  );
}

describe('RouteStopCard dark mode', () => {
  it('uses dark surface fill inside pin ring in dark mode', async () => {
    const { findByTestId } = render(
      <ThemeProvider>
        <DarkStopCard />
      </ThemeProvider>,
    );
    const pin = await findByTestId('route-stop-pin');
    const pinStyles = Array.isArray(pin.props.style) ? pin.props.style : [pin.props.style];
    expect(pinStyles).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundColor: darkTheme.colors.surface,
          borderColor: '#A78BFA',
        }),
      ]),
    );
  });
});
