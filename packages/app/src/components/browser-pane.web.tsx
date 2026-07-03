import { createElement, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { RotateCw } from "lucide-react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { useTranslation } from "react-i18next";
import { normalizeWorkspaceBrowserUrl, useBrowserStore } from "@/stores/browser-store";

interface BrowserPaneProps {
  browserId: string;
  serverId: string;
  workspaceId: string;
  cwd: string | null;
  isInteractive?: boolean;
  onFocusPane?: () => void;
}

const IFRAME_STYLE: CSSProperties = {
  border: "none",
  width: "100%",
  height: "100%",
};

export function BrowserPane({ browserId }: BrowserPaneProps) {
  const { theme } = useUnistyles();
  const { t } = useTranslation();
  const browser = useBrowserStore((state) => state.browsersById[browserId] ?? null);
  const updateBrowser = useBrowserStore((state) => state.updateBrowser);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [draftUrl, setDraftUrl] = useState(browser?.url ?? "https://example.com");
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    const nextUrl = browser?.url ?? "https://example.com";
    setDraftUrl((current) => (current === nextUrl ? current : nextUrl));
  }, [browser?.url]);

  const navigate = useCallback(
    (url: string) => {
      const normalized = normalizeWorkspaceBrowserUrl(url);
      updateBrowser(browserId, { url: normalized, isLoading: true });
      setIframeKey((k) => k + 1);
    },
    [browserId, updateBrowser],
  );

  const handleNavigateDraftUrl = useCallback(() => {
    navigate(draftUrl);
  }, [draftUrl, navigate]);

  const handleRefresh = useCallback(() => {
    if (browser?.url) {
      updateBrowser(browserId, { isLoading: true });
      setIframeKey((k) => k + 1);
    }
  }, [browser?.url, browserId, updateBrowser]);

  const handleIframeLoad = useCallback(() => {
    updateBrowser(browserId, { isLoading: false });
    try {
      const doc = iframeRef.current?.contentDocument;
      if (doc?.title) {
        updateBrowser(browserId, { title: doc.title });
      }
    } catch {
      // Cross-origin: can't read title
    }
  }, [browserId, updateBrowser]);

  const urlInputStyle = useMemo(
    () =>
      [
        styles.urlInput,
        {
          color: theme.colors.foreground,
          outlineStyle: "none",
        } as object,
      ],
    [theme.colors.foreground],
  );

  return (
    <View style={styles.container}>
      <View style={styles.chromeRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            browser?.isLoading
              ? t("workspace.browser.controls.stopLoading")
              : t("workspace.browser.controls.refresh")
          }
          onPress={handleRefresh}
          style={styles.iconButton}
        >
          <RotateCw size={16} color={theme.colors.foregroundMuted} />
        </Pressable>
        <View style={styles.urlBarWrap}>
          <TextInput
            accessibilityLabel={t("workspace.browser.controls.browserUrl")}
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setDraftUrl}
            onSubmitEditing={handleNavigateDraftUrl}
            placeholder={t("workspace.browser.controls.enterUrl")}
            placeholderTextColor={theme.colors.foregroundMuted}
            style={urlInputStyle}
            value={draftUrl}
          />
        </View>
      </View>
      <View style={styles.frameContainer}>
        {createElement("iframe", {
          key: iframeKey,
          ref: iframeRef,
          src: browser?.url ?? "https://example.com",
          style: IFRAME_STYLE,
          onLoad: handleIframeLoad,
          title: t("workspace.browser.controls.browserUrl"),
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  chromeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[1],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  urlBarWrap: {
    flex: 1,
  },
  urlInput: {
    fontSize: theme.fontSize.sm,
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[1],
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface2,
    fontFamily: "monospace",
  },
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  frameContainer: {
    flex: 1,
    overflow: "hidden",
  },
}));
