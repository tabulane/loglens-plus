import * as vscode from "vscode";
import { LicenseManager } from "./license";
import {
  collapseRepeats,
  filterLogLines,
  formatSummary,
  summarizeLog,
  type FilterOptions,
  type LogLevel,
} from "./log";

export function activate(context: vscode.ExtensionContext): void {
  const license = new LicenseManager(
    {
      get: (key) => context.secrets.get(key),
      store: (key, value) => context.secrets.store(key, value),
      delete: (key) => context.secrets.delete(key),
    },
    () => vscode.workspace.getConfiguration("loglens-plus").get<string>("gumroadProductId", ""),
    fetch,
    () => vscode.workspace.getConfiguration("loglens-plus").get<string>("allAccessProductId", "")
  );

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = "loglens-plus.showLicenseStatus";
  context.subscriptions.push(statusBar);

  const refreshStatusBar = async (): Promise<void> => {
    statusBar.text = (await license.isPro()) ? "$(key) LogLens Pro" : "$(key) LogLens Free";
    statusBar.tooltip = "LogLens license status";
    statusBar.show();
  };
  void refreshStatusBar();
  void license.recheckStored().then(refreshStatusBar, refreshStatusBar);

  const promptUpgrade = async (reason: string): Promise<void> => {
    const purchase = await vscode.window.showWarningMessage(reason, "Buy Pro", "Enter License Key");
    if (purchase === "Buy Pro") {
      await vscode.commands.executeCommand("loglens-plus.openPurchasePage");
    } else if (purchase === "Enter License Key") {
      await vscode.commands.executeCommand("loglens-plus.activateLicense");
    }
  };

  const requirePro = async (feature: string): Promise<boolean> => {
    if (await license.isPro()) return true;
    await promptUpgrade(`${feature} is a Pro feature.`);
    return false;
  };

  const promptFilter = async (): Promise<FilterOptions | undefined> => {
    const levelPick = await vscode.window.showQuickPick(
      [
        { label: "All levels", value: undefined as LogLevel | undefined },
        { label: "Info and above", value: "INFO" as LogLevel | undefined },
        { label: "Warnings and errors", value: "WARN" as LogLevel | undefined },
        { label: "Errors only (plus continuations)", value: "ERROR" as LogLevel | undefined },
      ],
      { placeHolder: "Minimum log level" }
    );
    if (!levelPick) return undefined;
    const queryInput = await vscode.window.showInputBox({
      title: "LogLens",
      prompt: "Filter text (empty = none). Prefix with regex: to match a regular expression",
      ignoreFocusOut: true,
    });
    if (queryInput === undefined) return undefined;
    const trimmed = queryInput.trim();
    if (trimmed.toLowerCase().startsWith("regex:")) {
      return { minLevel: levelPick.value, query: trimmed.slice(6).trim(), useRegex: true };
    }
    return { minLevel: levelPick.value, query: trimmed || undefined };
  };

  const currentText = (): { editor: vscode.TextEditor; text: string } | undefined => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      void vscode.window.showErrorMessage("Open a log file first.");
      return undefined;
    }
    const text =
      editor.selection && !editor.selection.isEmpty
        ? editor.document.getText(editor.selection)
        : editor.document.getText();
    return { editor, text };
  };

  const applyFilter = (text: string, opts: FilterOptions): string[] | undefined => {
    try {
      return filterLogLines(text, opts);
    } catch (err) {
      void vscode.window.showErrorMessage(
        `Invalid filter: ${err instanceof Error ? err.message : String(err)}`
      );
      return undefined;
    }
  };

  const openPreview = async (content: string): Promise<void> => {
    const doc = await vscode.workspace.openTextDocument({ content, language: "plaintext" });
    await vscode.window.showTextDocument(doc, { preview: true });
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("loglens-plus.filterFile", async () => {
      const got = currentText();
      if (!got) return;
      const opts = await promptFilter();
      if (!opts) return;
      const filtered = applyFilter(got.text, opts);
      if (!filtered) return;
      await openPreview(filtered.join("\n") + (filtered.length ? "\n" : ""));
      void vscode.window.showInformationMessage(`${filtered.length} line(s) match.`);
    }),
    vscode.commands.registerCommand("loglens-plus.summarize", async () => {
      const got = currentText();
      if (!got) return;
      await openPreview(formatSummary(summarizeLog(got.text)));
    }),
    vscode.commands.registerCommand("loglens-plus.exportFiltered", async () => {
      if (!(await requirePro("Exporting filtered logs"))) return;
      const got = currentText();
      if (!got) return;
      const opts = await promptFilter();
      if (!opts) return;
      const filtered = applyFilter(got.text, opts);
      if (!filtered) return;
      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.joinPath(
          vscode.workspace.workspaceFolders?.[0]?.uri ?? vscode.Uri.file("/"),
          "filtered.log"
        ),
        filters: { Log: ["log", "txt"] },
      });
      if (!uri) return;
      await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(filtered.join("\n") + "\n"));
      void vscode.window.showInformationMessage(`Saved ${filtered.length} line(s) to ${uri.fsPath}`);
    }),
    vscode.commands.registerCommand("loglens-plus.collapseRepeats", async () => {
      if (!(await requirePro("Collapsing repeated lines"))) return;
      const got = currentText();
      if (!got) return;
      const collapsed = collapseRepeats(got.text);
      await openPreview(collapsed.join("\n") + "\n");
    }),
    vscode.commands.registerCommand("loglens-plus.openPurchasePage", async () => {
      const url = vscode.workspace.getConfiguration("loglens-plus").get<string>("purchaseUrl", "").trim();
      if (!url) {
        void vscode.window.showWarningMessage(
          "The purchase URL is not configured yet. Set loglens-plus.purchaseUrl (see LAUNCH_CHECKLIST.md)."
        );
        return;
      }
      await vscode.env.openExternal(vscode.Uri.parse(url));
    }),
    vscode.commands.registerCommand("loglens-plus.activateLicense", async () => {
      const key = await vscode.window.showInputBox({
        title: "LogLens Pro",
        prompt: "Paste the license key from your Gumroad receipt",
        password: true,
        ignoreFocusOut: true,
        validateInput: (value) => (value.trim() ? undefined : "License key is required."),
      });
      if (!key) return;
      const outcome = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: "Verifying license on Gumroad...", cancellable: false },
        () => license.verify(key, true)
      );
      if (outcome.ok) {
        void vscode.window.showInformationMessage("LogLens Pro is activated. Thank you!");
      } else {
        void vscode.window.showErrorMessage(`Activation failed: ${outcome.reason}`);
      }
      await refreshStatusBar();
    }),
    vscode.commands.registerCommand("loglens-plus.deactivateLicense", async () => {
      await license.deactivate();
      await refreshStatusBar();
      void vscode.window.showInformationMessage("License key removed from this installation.");
    }),
    vscode.commands.registerCommand("loglens-plus.showLicenseStatus", async () => {
      if (await license.isPro()) {
        const state = await license.getState();
        void vscode.window.showInformationMessage(
          `LogLens Pro is active.${state ? ` Verified at ${state.verifiedAt}.` : ""}`
        );
      } else {
        await promptUpgrade("LogLens is running in Free mode.");
      }
    })
  );
}

export function deactivate(): void {
  // Nothing to dispose manually; SecretStorage persists the license.
}
