import java.io.DataInputStream;
import java.io.FileInputStream;
import java.lang.reflect.InvocationTargetException;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

/** JavaBox invokes this class by name. Program arguments use a dedicated file, not stdin. */
public final class CompileServer {
    public static void main(String[] ignored) {
        int status = 0;
        try (var config = new DataInputStream(new FileInputStream("/opt/ato/arguments"))) {
            // The pinned JavaBox demo does not apply the supplied main arguments.
            System.setProperty("user.dir", "/ATO/context");
            System.setProperty("java.io.tmpdir", "/ATO/tmp");
            var args = new String[6 + config.readInt()];
            args[0] = "-Xno-optimize";
            args[1] = "-jvm-target";
            args[2] = "1.8";
            args[3] = "-script";
            args[4] = "--";
            args[5] = "/ATO/code.kts";
            for (int i = 6; i < args.length; i++) {
                args[i] = new String(config.readNBytes(config.readInt()), StandardCharsets.UTF_8);
            }
            System.setProperty("kotlin.colors.enabled", "false");
            System.setProperty("kotlin.home", "/usr/share/kotlin");
            // Compiler first, to avoid repeatedly searching unrelated archives for compiler classes.
            String cp = String.join(":", java.util.List.of(
                "/usr/share/kotlin/lib/kotlin-compiler.jar",
                "/usr/share/kotlin/lib/kotlin-stdlib.jar",
                "/usr/share/kotlin/lib/kotlin-stdlib-jdk7.jar",
                "/usr/share/kotlin/lib/kotlin-stdlib-jdk8.jar",
                "/usr/share/kotlin/lib/kotlin-reflect.jar",
                "/usr/share/kotlin/lib/kotlin-script-runtime.jar",
                "/usr/share/kotlin/lib/annotations-13.0.jar"));
            var urls = new java.util.ArrayList<URL>();
            for (String s : cp.split(":")) urls.add(Path.of(s).toUri().toURL());
            var loader = new URLClassLoader(urls.toArray(URL[]::new));
            System.setProperty("java.class.path", cp);
            Thread.currentThread().setContextClassLoader(loader);
            var cli = Class.forName("org.jetbrains.kotlin.cli.jvm.K2JVMCompiler", true, loader);
            var exit = cli.getMethod("exec", java.io.PrintStream.class, String[].class)
                .invoke(cli.getConstructor().newInstance(), System.err, args);
            status = (int) exit.getClass().getMethod("getCode").invoke(exit);
        } catch (Throwable err) {
            Throwable cause = err instanceof InvocationTargetException ? err.getCause() : err;
            cause.printStackTrace(System.err);
            status = 1;
        }
        System.out.flush();
        System.err.flush();
        // JavaBox has a known shutdown-thread deadlock. Discard this VM without shutdown hooks.
        Runtime.getRuntime().halt(status);
    }
}
