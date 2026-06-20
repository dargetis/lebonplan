#!/bin/bash
#
# getenv.sh - Utilitaire de gestion de variables d'environnement
# Version: 1.5

show_help() {
    echo "getenv.sh v1.5 - Utilitaire de gestion de variables d'environnement"
    echo ""
    echo "Usage:"
    echo "  $(basename "$0") -v VARIABLE [-f ENV_FILE...] [-s] [-p PRIORITY] [-t]"
    echo "  $(basename "$0") --all [-f ENV_FILE...] [-s] [-p PRIORITY] [-t]"
    echo ""
    echo "Options:"
    echo "  -v, --variable   Nom de la variable a chercher"
    echo "  -f, --file       Fichier .env a utiliser (peut etre utilise plusieurs fois)"
    echo "                   Le dernier fichier a la priorite la plus elevee"
    echo "  -s, --system     Inclure les variables d'environnement systeme"
    echo "  -p, --priority   Definir la priorite (system-first|env-first)"
    echo "                   Par defaut: system-first"
    echo "  -t, --trace      Afficher la source de chaque variable"
    echo "  -a, --all        Afficher toutes les variables consolidees"
    echo "  -c, --clean      Afficher les variables sans commentaires"
    echo "  -h, --help       Afficher cette aide"
}

get_system_value() {
    local var_name="$1"
    printenv "$var_name"
}

get_env_value() {
    local var_name="$1"
    local file="$2"

    if [ ! -f "$file" ]; then
        return 1
    fi

    local value
    value=$(
        grep "^[[:space:]]*$var_name=" "$file" \
            | tail -n 1 \
            | sed -e "s/^[[:space:]]*$var_name=//" -e 's/[[:space:]]*#.*//' -e 's/\r$//'
    )

    if [ -n "$value" ]; then
        if [[ $value =~ ^\"(.*)\"$ ]] || [[ $value =~ ^\'(.*)\'$ ]]; then
            value="${BASH_REMATCH[1]}"
        fi
        echo "$value"
        return 0
    fi
    return 1
}

get_prioritized_value() {
    local var_name="$1"
    local value=""
    local source=""

    if [ "$priority_mode" = "system-first" ] && [ "$include_system" = true ]; then
        value=$(get_system_value "$var_name")
        [ -n "$value" ] && source="system"
    fi

    if [ -z "$value" ] || [ "$priority_mode" = "env-first" ]; then
        for ((i=${#files[@]}-1; i>=0; i--)); do
            local file="${files[$i]}"
            if [ -f "$file" ]; then
                local current_value
                current_value=$(get_env_value "$var_name" "$file")
                if [ -n "$current_value" ]; then
                    value="$current_value"
                    source="$file"
                    break
                fi
            fi
        done
    fi

    if [ -z "$value" ] && [ "$priority_mode" = "env-first" ] && [ "$include_system" = true ]; then
        value=$(get_system_value "$var_name")
        [ -n "$value" ] && source="system"
    fi

    if [ -n "$value" ]; then
        if [ "$trace_source" = true ]; then
            echo "$value # source: $source"
        else
            echo "$value"
        fi
        return 0
    fi
    return 1
}

list_all_vars() {
    declare -A final_vars
    declare -A var_sources
    declare -A has_quotes

    if [ "$clean_output" = false ]; then
        echo "# Variables consolidees (priorite systeme: $priority_mode)"
        echo "# Fichiers (derniere priorite -> premiere priorite): ${files[*]}"
        echo ""
    fi

    if [ "$include_system" = true ]; then
        while IFS='=' read -r key value; do
            if [ -n "$key" ] && [[ $key =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
                if [ "$priority_mode" = "system-first" ]; then
                    final_vars["$key"]="$value"
                    var_sources["$key"]="system"
                elif [ -z "${final_vars[$key]}" ]; then
                    final_vars["$key"]="$value"
                    var_sources["$key"]="system"
                fi
            fi
        done < <(printenv | grep -E '^[A-Za-z_][A-Za-z0-9_]*=')
    fi

    for file in "${files[@]}"; do
        if [ ! -f "$file" ]; then
            continue
        fi

        while IFS= read -r line; do
            if [[ $line =~ ^[[:space:]]*# ]] || [[ -z $line ]]; then
                continue
            fi

            if [[ $line =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]]; then
                key="${BASH_REMATCH[1]}"
                value="${BASH_REMATCH[2]}"

                if [[ $value =~ ^\".*\"$ ]] || [[ $value =~ ^\'.*\'$ ]]; then
                    has_quotes["$key"]=1
                fi

                value=$(echo "$value" | sed -e "s/^['\"]//;s/['\"]$//" -e 's/[[:space:]]*#.*$//')

                if [ "$priority_mode" = "env-first" ] || [ -z "${var_sources[$key]}" ] || [ "${var_sources[$key]}" != "system" ]; then
                    final_vars["$key"]="$value"
                    var_sources["$key"]="$file"
                fi
            fi
        done < "$file"
    done

    local count=0
    if [ "$include_system" = true ] && [ -n "${!final_vars[@]}" ]; then
        if [ "$trace_source" = true ] && [ "$clean_output" = false ]; then
            echo "# Source: system"
        fi
        for key in "${!final_vars[@]}"; do
            if [ "${var_sources[$key]}" = "system" ]; then
                value="${final_vars[$key]}"
                echo "$key=$value"
                ((count++))
            fi
        done
        [ "$trace_source" = true ] && [ "$clean_output" = false ] && echo ""
    fi

    for file in "${files[@]}"; do
        if [ ! -f "$file" ]; then
            continue
        fi
        if [ "$trace_source" = true ] && [ "$clean_output" = false ]; then
            echo "# Source: $file"
        fi
        for key in "${!final_vars[@]}"; do
            if [ "${var_sources[$key]}" = "$file" ]; then
                value="${final_vars[$key]}"
                if [[ -n "${has_quotes[$key]}" ]] || [[ $value =~ [[:space:]] ]] || [[ $value =~ [#] ]] || [[ -z $value ]]; then
                    echo "$key=\"$value\""
                else
                    echo "$key=$value"
                fi
                ((count++))
            fi
        done
        [ "$trace_source" = true ] && [ "$clean_output" = false ] && echo ""
    done

    if [ $count -eq 0 ]; then
        [ "$clean_output" = false ] && echo "# Aucune variable trouvee"
        return 1
    fi

    if [ "$clean_output" = false ]; then
        echo "# Total: $count variables"
    fi
    return 0
}

variable=""
files=()
all_vars=false
clean_output=false
include_system=false
priority_mode="system-first"
trace_source=false

while [[ $# -gt 0 ]]; do
    case $1 in
        -v|--variable)
            if [ -z "$2" ] || [[ "$2" == -* ]]; then
                echo "# Erreur: La variable est requise apres -v/--variable" >&2
                exit 1
            fi
            variable="$2"
            shift 2
            ;;
        -f|--file)
            if [ -z "$2" ] || [[ "$2" == -* ]]; then
                echo "# Erreur: Le chemin du fichier est requis apres -f/--file" >&2
                exit 1
            fi
            files+=("$2")
            shift 2
            ;;
        -s|--system)
            include_system=true
            shift
            ;;
        -p|--priority)
            if [ -z "$2" ] || [[ "$2" == -* ]] || ([ "$2" != "system-first" ] && [ "$2" != "env-first" ]); then
                echo "# Erreur: Mode de priorite invalide (system-first|env-first)" >&2
                exit 1
            fi
            priority_mode="$2"
            shift 2
            ;;
        -t|--trace)
            trace_source=true
            shift
            ;;
        -a|--all)
            all_vars=true
            shift
            ;;
        -c|--clean)
            clean_output=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            echo "# Erreur: Option inconnue: $1" >&2
            show_help
            exit 1
            ;;
    esac
done

if [ "$all_vars" = true ]; then
    list_all_vars
    exit $?
fi

if [ -z "$variable" ]; then
    echo "# Erreur: vous devez fournir une variable avec -v/--variable" >&2
    show_help
    exit 1
fi

get_prioritized_value "$variable"
