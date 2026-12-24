import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StatusBar,
  TextInput,
  Switch,
  ActivityIndicator,
  AppState,
  Platform,
  Linking,
  useColorScheme,
  KeyboardAvoidingView,
  BackHandler,
} from "react-native";
import { SafeAreaView, SafeAreaProvider } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { usePreventScreenCapture } from "expo-screen-capture";
import { Arch, Profile, row, shape, samples, color } from "./src/teeth";
import { client, Account, Problem, clinicLink } from "./src/api";
import { Key, words } from "./src/words";

type Page =
  | "home"
  | "visits"
  | "teeth"
  | "settings"
  | "login"
  | "reset"
  | "link"
  | "account"
  | "welcome";
const tabs = ["home", "teeth", "visits", "settings"] as const;
type Glyph = React.ComponentProps<typeof Icon>["name"];
const icons: Glyph[] = [
  "home-outline",
  "tooth-outline",
  "calendar-month-outline",
  "tune-variant",
];
const site = process.env.EXPO_PUBLIC_WEB_ORIGIN;
const base = process.env.EXPO_PUBLIC_API_ORIGIN;
const locales = ["en", "fr", "ar"];
const languages = ["English", "Français", "العربية"];
function Privacy() {
  usePreventScreenCapture();
  return null;
}
export default function App() {
  return (
    <SafeAreaProvider>
      <Mobile />
    </SafeAreaProvider>
  );
}
export function Mobile() {
  const [page, setPage] = useState<Page>("welcome"),
    [lang, setLang] = useState(0),
    [dark, setDark] = useState(useColorScheme() === "dark");
  const [kid, setKid] = useState(false),
    [lower, setLower] = useState(false),
    [id, setId] = useState(16),
    [open, setOpen] = useState(false);
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [link, setLink] = useState(""),
    [confirm, setConfirm] = useState<"arrival" | "budget" | null>(null);
  const [sender, setSender] = useState("");
  const [account, setAccount] = useState<Account>(),
    [notice, setNotice] = useState<Key>(),
    [busy, setBusy] = useState(false);
  const api = useRef(client(base)).current,
    seq = useRef(0),
    pending = useRef(false);
  const demo = tabs.some((x) => x === page);
  const rtl = lang === 2,
    t = (key: Key) => words[key][lang];
  const bg = dark ? "#0b1b28" : "#f2f6f9",
    paper = dark ? "#162d3c" : "#ffffff",
    ink = dark ? "#f5fbff" : "#102f44",
    muted = dark ? "#b0c8d5" : "#52697b",
    blue = dark ? "#78d6ff" : "#00689b",
    navy = "#10364d",
    mint = "#84f4d6";
  const line = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  };
  const card = {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 19,
    gap: 12,
  };
  const ids = row(lower, kid),
    chart = samples[+kid],
    entry = chart[id],
    pos = shape(id);
  const name = kid ? "Leo" : "Maya";
  const clinic = kid ? "Cedar Kids" : "Cedar Dental";
  function select(child: boolean, bottom = false) {
    setKid(child);
    setLower(bottom);
    setId(row(bottom, child)[child ? 0 : 2]);
    setOpen(false);
  }
  function go(p: Page) {
    seq.current++;
    pending.current = false;
    setBusy(false);
    setPassword("");
    setEmail("");
    setConfirm(null);
    setSender("");
    setLink("");
    setNotice(undefined);
    setOpen(false);
    setAccount(undefined);
    setPage(p);
    if (p === "welcome") select(false);
  }
  function exit() {
    const rev = api.logout();
    go("welcome");
    const current = seq.current;
    rev.catch(() => {
      if (seq.current === current) setNotice("remote");
    });
  }
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active" && !demo) exit();
    });
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page === "welcome") return false;
      if (demo && page !== "home") go("home");
      else exit();
      return true;
    });
    return () => {
      sub.remove();
      back.remove();
    };
  }, [page]);
  useEffect(
    () => () => {
      seq.current++;
      void api.logout().catch(() => {});
    },
    [],
  );
  async function act() {
    if (pending.current) return;
    pending.current = true;
    const n = ++seq.current;
    setBusy(true);
    setNotice(undefined);
    try {
      if (page === "link") {
        const parsed = clinicLink(link, site);
        if (!confirm) {
          if (parsed.kind === "budget") {
            const name = await api.estimateSender(link, site);
            if (n !== seq.current) return;
            setSender(name);
          }
          setConfirm(parsed.kind);
          return;
        }
        if (parsed.kind !== confirm) throw new Problem("invalid");
        if (parsed.kind === "budget") {
          await Linking.openURL(parsed.url);
          if (n === seq.current) go("welcome");
          return;
        }
        await api.checkIn(link, site);
        if (n === seq.current) {
          go("welcome");
          setNotice("done");
        }
      } else if (page === "reset") {
        await api.reset(email, locales[lang]);
        if (n === seq.current) {
          go("welcome");
          setNotice("sent");
        }
      } else {
        const user = await api.login(email, password);
        if (n === seq.current) {
          go("account");
          setAccount(user);
        }
      }
    } catch (err) {
      if (n === seq.current) {
        setPassword("");
        setConfirm(null);
        setSender("");
        setNotice(err instanceof Problem ? err.key : "server");
      }
    } finally {
      if (n === seq.current) {
        setBusy(false);
        pending.current = false;
      }
    }
  }
  function label(value: string, size = 16, c = ink, strong = false) {
    return (
      <Text
        style={{
          fontSize: size,
          color: c,
          fontWeight: strong ? "700" : "400",
          textAlign: rtl ? "right" : "left",
          writingDirection: rtl ? "rtl" : "ltr",
        }}
      >
        {value}
      </Text>
    );
  }
  function button(
    title: string,
    press: () => void,
    icon: Glyph = "arrow-right",
    primary = false,
    disabled = false,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        disabled={disabled}
        onPress={press}
        style={({ pressed }) => ({
          ...line,
          backgroundColor: primary ? "#00689b" : paper,
          borderRadius: 18,
          minHeight: 56,
          padding: 15,
          opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
        })}
      >
        <Icon name={icon} size={23} color={primary ? "white" : blue} />
        <View style={{ flex: 1 }}>
          {label(title, 16, primary ? "white" : ink, true)}
        </View>
        <Icon
          name={rtl ? "chevron-left" : "chevron-right"}
          size={22}
          color={primary ? "white" : muted}
        />
      </Pressable>
    );
  }
  function toggle(
    labels: string[],
    selected: number,
    choose: (i: number) => void,
  ) {
    return (
      <View
        style={{
          ...line,
          backgroundColor: paper,
          borderRadius: 17,
          padding: 4,
          gap: 3,
        }}
      >
        {labels.map((v, i) => (
          <Pressable
            accessibilityRole="button"
            key={v}
            accessibilityState={{ selected: i === selected }}
            onPress={() => choose(i)}
            style={{
              flex: 1,
              minHeight: 44,
              padding: 5,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 14,
              backgroundColor: i === selected ? navy : paper,
            }}
          >
            {label(v, 15, i === selected ? "white" : ink, true)}
          </Pressable>
        ))}
      </View>
    );
  }
  function input(k: Key, value: string, change: (s: string) => void) {
    return (
      <TextInput
        placeholder={t(k)}
        accessibilityLabel={t(k)}
        placeholderTextColor={muted}
        value={value}
        onChangeText={(v) => {
          change(v);
          setConfirm(null);
          setSender("");
          setNotice(undefined);
        }}
        autoCorrect={false}
        editable={!busy}
        secureTextEntry={k !== "email"}
        autoComplete={
          k === "email" ? "email" : k === "pass" ? "current-password" : "off"
        }
        autoCapitalize="none"
        keyboardType={k === "email" ? "email-address" : "default"}
        style={{
          color: ink,
          backgroundColor: paper,
          borderRadius: 16,
          padding: 16,
          fontSize: 17,
          minHeight: 56,
        }}
      />
    );
  }
  const prefs = (
    <>
      {toggle(languages, lang, setLang)}
      <View
        style={{
          ...line,
          justifyContent: "space-between",
          paddingHorizontal: 8,
        }}
      >
        {label(t("dark"), 15, muted)}
        <Switch
          accessibilityLabel={t("dark")}
          value={dark}
          onValueChange={setDark}
        />
      </View>
    </>
  );
  const hero = (
    <View style={{ ...card, backgroundColor: navy, padding: 24 }}>
      <View style={line}>
        <Icon name="tooth-outline" size={38} color={mint} />
        {label("Dentisflow", 23, "white", true)}
      </View>
      {label(t("welcome"), 31, "white", true)}
      {label(t("intro"), 17, "#daecf3")}
    </View>
  );
  function date(past: boolean) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + (past ? -31 : kid ? 6 : 3));
    d.setUTCHours(kid ? 10 : 8, 30, 0, 0);
    return new Intl.DateTimeFormat(locales[lang], {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Beirut",
    }).format(d);
  }
  const upcoming = (
    <View style={card}>
      {label(t("next"), 15, blue, true)}
      {label(date(false), 23, ink, true)}
      {label(clinic + " · " + t(kid ? "exam" : "clean"), 16, muted)}
      {open && (
        <>
          {label(kid ? "Dr. Sami" : "Dr. Lina", 17, ink, true)}
          {label(t("time") + " · Asia/Beirut", 15, muted)}
        </>
      )}
      {button(
        t("more"),
        () => (page === "home" ? go("visits") : setOpen(!open)),
        "calendar-clock-outline",
        true,
      )}
    </View>
  );
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: bg, direction: rtl ? "rtl" : "ltr" }}
    >
      {Platform.OS !== "web" && !demo && page !== "welcome" && <Privacy />}
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, width: "100%", maxWidth: 560, alignSelf: "center" }}
      >
        {demo && (
          <View
            style={{
              ...line,
              justifyContent: "space-between",
              paddingHorizontal: 18,
              minHeight: 50,
              flexWrap: "wrap",
            }}
          >
            {label(t("sample") + " · " + name, 14, blue, true)}
            <Pressable
              accessibilityRole="button"
              onPress={exit}
              style={{ paddingVertical: 13 }}
            >
              {label(t("exit"), 14, muted, true)}
            </Pressable>
          </View>
        )}
        <ScrollView
          key={page}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 18,
            paddingTop: demo ? 4 : 20,
            gap: 14,
            paddingBottom: 34,
          }}
        >
          {!demo &&
            page !== "welcome" &&
            page !== "account" &&
            button(t("back"), exit, "arrow-left")}
          {page === "welcome"
            ? hero
            : label(
                page === "home" ? name + " · " + clinic : t(page),
                26,
                ink,
                true,
              )}
          {notice && (
            <View accessibilityRole="alert" style={card}>
              {label(t(notice), 16, blue, true)}
            </View>
          )}
          {page === "welcome" && (
            <>
              {button(t("start"), () => go("teeth"), "tooth-outline", true)}
              {button(t("link"), () => go("link"), "link-variant")}
              {button(t("login"), () => go("login"), "account-outline")}
              {prefs}
            </>
          )}
          {page === "link" && (
            <>
              {label(t("linkHelp"), 16, muted)}
              {input("link", link, setLink)}
              {sender !== "" && (
                <View style={card}>
                  {label(t("clinic"), 14, muted)}
                  {label(sender, 20, ink, true)}
                </View>
              )}
              {button(
                t(confirm ?? "review"),
                act,
                "shield-check-outline",
                true,
                busy || !link,
              )}
            </>
          )}
          {(page === "login" || page === "reset") && (
            <>
              {input("email", email, setEmail)}
              {page === "login" && input("pass", password, setPassword)}
              {button(
                t(page),
                act,
                "lock-outline",
                true,
                busy || !email.trim() || (page === "login" && !password),
              )}
              {page === "login" &&
                button(t("forgot"), () => go("reset"), "key-outline")}
              {label(t("locked"), 15, muted)}
            </>
          )}
          {busy && <ActivityIndicator color={blue} />}
          {page === "account" && account && (
            <>
              <View style={card}>
                {label(account.name, 23, ink, true)}
                {label(account.clinic + " · " + account.zone, 16, muted)}
                {label(t("locked"))}
              </View>
              {button(t("logout"), exit, "logout", true)}
            </>
          )}
          {page === "home" && (
            <>
              {toggle(
                ["Maya · " + t("adult"), "Leo · " + t("child")],
                +kid,
                (i) => select(!!i),
              )}
              {upcoming}
              {button(t("teeth"), () => go("teeth"), "tooth-outline")}
            </>
          )}
          {page === "visits" && (
            <>
              {upcoming}
              <View style={card}>
                {label(t("past"), 18, ink, true)}
                {label(date(true) + " · " + t("exam"), 16, muted)}
              </View>
            </>
          )}
          {page === "settings" && (
            <>
              {label(t("person"), 16, muted)}
              {toggle(
                ["Maya · " + t("adult"), "Leo · " + t("child")],
                +kid,
                (i) => select(!!i),
              )}
              {label(t("language"), 16, muted)}
              {prefs}
            </>
          )}
          {page === "teeth" && (
            <>
              {toggle([t("upper"), t("lower")], +lower, (i) =>
                select(kid, !!i),
              )}
              <View
                style={{ ...card, backgroundColor: navy, padding: 12, gap: 5 }}
              >
                <View
                  style={{
                    ...line,
                    direction: "ltr",
                    justifyContent: "space-between",
                    paddingHorizontal: 6,
                  }}
                >
                  {label(t("right"), 13, "#c7dde9")}
                  {label(t("left"), 13, "#c7dde9")}
                </View>
                <View>
                  <Arch
                    ids={ids}
                    lower={lower}
                    selected={id}
                    chart={chart}
                    onPick={setId}
                  />
                  <View
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      left: "32%",
                      width: "36%",
                      top: lower ? "15%" : "48%",
                      alignItems: "center",
                    }}
                  >
                    {label("FDI", 13, "#bedbe7", true)}
                    {label(String(id), 34, "white", true)}
                  </View>
                </View>
                <View
                  style={{
                    ...line,
                    justifyContent: "center",
                    flexWrap: "wrap",
                    padding: 6,
                  }}
                >
                  {(["planned", "performed"] as const).map((key) => (
                    <View key={key} style={line}>
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor:
                            key === "planned" ? "#FFAD57" : "#30DDC0",
                        }}
                      />
                      {label(t(key), 14, "white")}
                    </View>
                  ))}
                </View>
              </View>
              <View style={{ ...card, ...line }}>
                <Profile id={id} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View accessibilityLiveRegion="polite">
                    {label(
                      t(
                        pos < 3
                          ? "incisor"
                          : pos === 3
                            ? "canine"
                            : pos < 6
                              ? "premolar"
                              : "molar",
                      ) +
                        " · " +
                        id,
                      20,
                      ink,
                      true,
                    )}
                  </View>
                  {entry ? (
                    <>
                      {label(
                        t(entry.label) + " · " + t(entry.status),
                        16,
                        blue,
                        true,
                      )}
                      {label(
                        t(entry.surface) + " (" + entry.surface + ")",
                        15,
                        muted,
                      )}
                    </>
                  ) : (
                    label(t("empty"), 15, muted)
                  )}
                </View>
              </View>
              {label(t("tap"), 15, muted)}
              <View
                style={{
                  ...line,
                  direction: "ltr",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                {ids.map((n) => (
                  <Pressable
                    key={n}
                    accessibilityRole="button"
                    accessibilityLabel={
                      "FDI " + n + (chart[n] ? " " + t(chart[n]!.status) : "")
                    }
                    accessibilityState={{ selected: id === n }}
                    onPress={() => setId(n)}
                    style={{
                      minWidth: 46,
                      minHeight: 46,
                      padding: 5,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: id === n ? navy : paper,
                      borderRadius: 14,
                      borderBottomWidth: 3,
                      borderColor: chart[n] ? color(chart[n]) : "transparent",
                    }}
                  >
                    {label(String(n), 16, id === n ? "white" : ink, true)}
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </ScrollView>
        {demo && (
          <View
            style={{
              ...line,
              gap: 0,
              backgroundColor: paper,
              borderRadius: 22,
              padding: 6,
              marginHorizontal: 10,
              marginBottom: 6,
            }}
          >
            {tabs.map((k, i) => (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: page === k }}
                key={k}
                onPress={() => go(k)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Icon
                  name={icons[i]}
                  size={25}
                  color={page === k ? blue : muted}
                />
                {label(t(k), 13, page === k ? blue : muted, page === k)}
              </Pressable>
            ))}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
