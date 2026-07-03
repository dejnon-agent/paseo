import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { WebView } from "react-native-webview";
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

export function BrowserPane({ browserId }: BrowserPaneProps) {
  const { theme } = useUnistyles();
  const { t } = useTranslation();
  const browser = useBrowserStore((state) => state.browsersById[browserId] ?? null);
  const updateBrowser = useBrowserStore((state) => state.updateBrowser);
  const [draftUrl, setDraftUrl] = useState(browser?.url ?? "https://example.com");
  const [webViewKey, setWebViewKey] = useState(0);

  const displayedUrl = browser?.url ?? "https://example.com";

  const navigate = useCallback(
    (url: string) => {
      const normalized = normalizeWorkspaceBrowserUrl(url);
      updateBrowser(browserId, { url: normalized, isLoading: true });
      setWebViewKey((k) => k + 1);
    },
    [browserId, updateBrowser],
  );

  const handleNavigateDraftUrl = useCallback(() => {
    navigate(draftUrl);
  }, [draftUrl, navigate]);

  const handleRefresh = useCallback(() => {
    if (browser?.url) {
      updateBrowser(browserId, { isLoading: true });
      setWebViewKey((k) => k + 1);
    }
  }, [browser?.url, browserId, updateBrowser]);

  const urlInputStyle = useMemo(
    () => [
      styles.urlInput,
      {
        color: theme.colors.foreground,
      },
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
        <WebView
          key={webViewKey}
          source={{ uri: displayedUrl }}
          onLoad={() => updateBrowser(browserId, { isLoading: false })}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
        />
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
  webview: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
}));
